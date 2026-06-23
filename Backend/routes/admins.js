const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Admin = require('../models/Admin');
const Report = require('../models/Report');
const { adminAuth, superAdminAuth } = require('../middleware/auth');

// @route   GET /api/admins/dashboard
// @desc    Get admin dashboard stats
router.get('/dashboard', adminAuth, async (req, res) => {
  try {
    const admin = req.admin;
    let query = {};

    // If not super admin, filter by department
    if (admin.role !== 'superadmin') {
      query.department = admin.department;
    }

    const reports = await Report.find(query);
    const total = reports.length;
    const pending = reports.filter(r => r.status === 'Submitted').length;
    const inProgress = reports.filter(r => r.status === 'In Progress' || r.status === 'Assigned').length;
    const resolved = reports.filter(r => r.status === 'Resolved').length;

    // Calculate resolution rate
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

    // Get recent reports
    const recentReports = await Report.find(query)
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      success: true,
      stats: {
        total,
        pending,
        inProgress,
        resolved,
        resolutionRate
      },
      recentReports
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   GET /api/admins/reports
// @desc    Get reports for admin's department
router.get('/reports', adminAuth, async (req, res) => {
  try {
    const admin = req.admin;
    const { status, category, limit = 20, page = 1 } = req.query;

    let query = {};
    if (admin.role !== 'superadmin') {
      query.department = admin.department;
    }
    if (status) query.status = status;
    if (category) query.category = category;

    const skip = (page - 1) * limit;

    const reports = await Report.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip)
      .populate('userId', 'name email phone');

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
    console.error('Get admin reports error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   GET /api/admins/departments
// @desc    Get all departments with stats (Super Admin only)
router.get('/departments', superAdminAuth, async (req, res) => {
  try {
    const departments = [
      'Public Works Department',
      'Water Supply Department',
      'Electricity Board',
      'Sanitation Department',
      'Traffic Management',
      'Parks & Recreation',
      'Municipal Office'
    ];

    const departmentStats = await Promise.all(departments.map(async (dept) => {
      const reports = await Report.find({ department: dept });
      return {
        department: dept,
        total: reports.length,
        pending: reports.filter(r => r.status === 'Submitted').length,
        inProgress: reports.filter(r => r.status === 'In Progress' || r.status === 'Assigned').length,
        resolved: reports.filter(r => r.status === 'Resolved').length,
        overdue: reports.filter(r => {
          if (!r.deadline || r.status === 'Resolved') return false;
          return new Date() > new Date(r.deadline);
        }).length
      };
    }));

    res.json({ success: true, departments: departmentStats });
  } catch (error) {
    console.error('Department stats error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;