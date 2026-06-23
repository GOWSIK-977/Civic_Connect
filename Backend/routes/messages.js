const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Message = require('../models/Message');
const { adminAuth } = require('../middleware/auth');

// @route   GET /api/messages
// @desc    Get admin messages
// @access  Private (Admin only)
router.get('/', adminAuth, async (req, res) => {
  try {
    const admin = req.admin;
    let query = {};

    if (admin.role !== 'superadmin') {
      // Regular admin sees messages sent to their department or sent by them
      query = {
        $or: [
          { recipientDepartment: admin.department },
          { sender: admin._id }
        ]
      };
    }

    const messages = await Message.find(query)
      .sort({ createdAt: -1 })
      .populate('sender', 'name email role');

    res.json({
      success: true,
      messages
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   POST /api/messages
// @desc    Send a message
// @access  Private (Admin only)
router.post('/', [
  adminAuth,
  body('recipientDepartment').notEmpty().withMessage('Recipient department is required'),
  body('subject').notEmpty().withMessage('Subject is required'),
  body('message').notEmpty().withMessage('Message body is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { recipientDepartment, subject, message, priority, type, reportId, attachments } = req.body;
    const sender = req.admin._id;
    const senderDepartment = req.admin.department;

    const newMessage = await Message.create({
      sender,
      senderDepartment,
      recipientDepartment,
      subject,
      message,
      priority: priority || 'medium',
      type: type || 'admin_message',
      reportId: reportId || null,
      attachments: attachments || []
    });

    res.status(201).json({
      success: true,
      message: newMessage
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   PUT /api/messages/:id/read
// @desc    Mark a message as read
// @access  Private (Admin only)
router.put('/:id/read', adminAuth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    // Verify recipient permissions
    if (req.admin.role !== 'superadmin' && message.recipientDepartment !== req.admin.department) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    message.read = true;
    message.readAt = new Date();
    await message.save();

    res.json({
      success: true,
      message
    });
  } catch (error) {
    console.error('Mark message read error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
