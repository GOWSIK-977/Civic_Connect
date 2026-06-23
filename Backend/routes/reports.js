const express = require('express');
const router = express.Router();
const { body, param, validationResult } = require('express-validator');
const Report = require('../models/Report');
const Notification = require('../models/Notification');
const Message = require('../models/Message');
const { auth, adminAuth } = require('../middleware/auth');
const { getDepartmentForCategory } = require('../utils/helpers');

// @route   POST /api/reports
// @desc    Create a new report
router.post('/', [
  auth,
  body('title').notEmpty().withMessage('Title is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('category').notEmpty().withMessage('Category is required'),
  body('location').notEmpty().withMessage('Location is required'),
  body('latitude').isFloat().withMessage('Valid latitude is required'),
  body('longitude').isFloat().withMessage('Valid longitude is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { title, description, category, location, latitude, longitude, image } = req.body;
    const userId = req.user.id;

    // Generate report ID
    const year = new Date().getFullYear();
    const count = await Report.countDocuments() + 1;
    const reportId = `CIVIC-${year}-${String(count).padStart(4, '0')}`;

    // Determine department
    const department = getDepartmentForCategory(category);

    const report = await Report.create({
      id: reportId,
      title,
      description,
      category,
      location,
      locationText: location,
      latitude,
      longitude,
      image: image || null,
      department,
      userId,
      status: 'Submitted'
    });

    // Create notification for user
    await Notification.create({
      userId,
      title: 'Report Submitted',
      message: `Your report "${title}" has been submitted successfully. Reference ID: ${reportId}`,
      type: 'system',
      reportId
    });

    // Notify admin via socket
    const io = req.app.get('io');
    io.to(`admin_${department}`).emit('newReport', { report });

    res.status(201).json({
      success: true,
      report
    });
  } catch (error) {
    console.error('Create report error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   GET /api/reports
// @desc    Get all reports for a user
router.get('/', auth, async (req, res) => {
  try {
    const { status, category, limit = 20, page = 1 } = req.query;
    const userId = req.user.id;

    const query = { userId };
    if (status) query.status = status;
    if (category) query.category = category;

    const skip = (page - 1) * limit;

    const reports = await Report.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Report.countDocuments(query);

    res.json({
      success: true,
      reports,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get reports error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   GET /api/reports/:id
// @desc    Get a single report by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const report = await Report.findOne({ id: req.params.id });
    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }

    // Check if user owns this report
    if (report.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    res.json({ success: true, report });
  } catch (error) {
    console.error('Get report error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   PUT /api/reports/:id/status
// @desc    Update report status (Admin only)
router.put('/:id/status', [
  adminAuth,
  body('status').isIn(['Submitted', 'Assigned', 'In Progress', 'Resolved', 'Rejected'])
    .withMessage('Invalid status')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { status, workDescription, completionPhoto } = req.body;
    const adminId = req.admin.id;
    const admin = req.admin;

    const report = await Report.findOne({ id: req.params.id });
    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }

    const updates = { status };
    let notificationMessage = '';

    if (status === 'Assigned') {
      updates.assignedTo = adminId;
      updates.assignedAt = new Date();
      updates.deadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      notificationMessage = `Your report "${report.title}" has been assigned to ${admin.department}.`;
    }

    if (status === 'In Progress') {
      notificationMessage = `Work has started on your report "${report.title}".`;
    }

    if (status === 'Resolved') {
      if (!workDescription || !completionPhoto) {
        return res.status(400).json({
          success: false,
          message: 'Work description and completion photo are required for resolution'
        });
      }
      updates.workDescription = workDescription;
      updates.completionPhoto = completionPhoto;
      updates.completedBy = admin.department;
      updates.completionDate = new Date();
      notificationMessage = `✅ Your report "${report.title}" has been resolved!`;
    }

    if (status === 'Rejected') {
      notificationMessage = `❌ Your report "${report.title}" has been rejected.`;
    }

    const updatedReport = await Report.findOneAndUpdate(
      { id: req.params.id },
      updates,
      { new: true }
    );

    // Create notification
    await Notification.create({
      userId: report.userId,
      title: `Report ${status}`,
      message: notificationMessage,
      type: 'status_update',
      reportId: report.id
    });

    // If resolved, create message for super admin
    if (status === 'Resolved') {
      await Message.create({
        sender: adminId,
        senderDepartment: admin.department,
        recipientDepartment: 'Super Admin',
        subject: `✅ Work Completed: ${report.title}`,
        message: `Work has been completed for issue "${report.title}" by ${admin.department}.`,
        priority: 'high',
        type: 'work_completion',
        reportId: report.id,
        attachments: completionPhoto ? [{ name: 'Completion Photo', url: completionPhoto, type: 'image' }] : []
      });
    }

    // Check if deadline is missed
    if (report.deadline && status !== 'Resolved' && new Date() > new Date(report.deadline)) {
      await Message.create({
        sender: adminId,
        senderDepartment: admin.department,
        recipientDepartment: 'Super Admin',
        subject: `⏰ DEADLINE MISSED: ${report.title}`,
        message: `⚠️ ${admin.department} has missed the deadline for issue "${report.title}".`,
        priority: 'high',
        type: 'deadline_alert',
        reportId: report.id
      });
    }

    // Send real-time notification
    const io = req.app.get('io');
    io.to(`user_${report.userId}`).emit('reportStatusUpdate', { report: updatedReport });

    res.json({
      success: true,
      report: updatedReport,
      message: notificationMessage
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;