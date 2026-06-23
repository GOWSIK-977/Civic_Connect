const mongoose = require('mongoose');

const ReportSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true
  },
  title: {
    type: String,
    required: [true, 'Please provide a title'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Please provide a description'],
    trim: true,
    maxlength: [1000, 'Description cannot be more than 1000 characters']
  },
  category: {
    type: String,
    required: true,
    enum: [
      'Roads & Infrastructure',
      'Water Supply & Drainage',
      'Electricity & Power',
      'Sanitation & Waste',
      'Traffic & Transport',
      'Parks & Public Spaces',
      'Other Services'
    ]
  },
  location: {
    type: String,
    required: true,
    trim: true
  },
  locationText: {
    type: String,
    trim: true
  },
  latitude: {
    type: Number,
    required: true
  },
  longitude: {
    type: Number,
    required: true
  },
  image: {
    type: String,
    default: null
  },
  status: {
    type: String,
    enum: ['Submitted', 'Assigned', 'In Progress', 'Resolved', 'Rejected'],
    default: 'Submitted'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  department: {
    type: String,
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null
  },
  deadline: {
    type: Date,
    default: null
  },
  assignedAt: {
    type: Date,
    default: null
  },
  completionPhoto: {
    type: String,
    default: null
  },
  workDescription: {
    type: String,
    default: null
  },
  completedBy: {
    type: String,
    default: null
  },
  completionDate: {
    type: Date,
    default: null
  },
  estimatedTime: {
    type: Number,
    default: null // in hours
  },
  actualTime: {
    type: Number,
    default: null // in hours
  },
  feedback: {
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    comment: {
      type: String,
      trim: true
    },
    givenAt: {
      type: Date
    }
  },
  viewedByCitizen: {
    type: Boolean,
    default: false
  },
  notifiedAdmin: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes for faster queries
ReportSchema.index({ userId: 1 });
ReportSchema.index({ department: 1 });
ReportSchema.index({ status: 1 });
ReportSchema.index({ category: 1 });
ReportSchema.index({ latitude: 1, longitude: 1 });
ReportSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Report', ReportSchema);