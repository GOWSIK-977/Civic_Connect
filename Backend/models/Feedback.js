const mongoose = require('mongoose');

const FeedbackSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  reportId: {
    type: String,
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  comment: {
    type: String,
    trim: true,
    maxlength: [500, 'Comment cannot be more than 500 characters']
  },
  category: {
    type: String,
    enum: [
      'timeliness',
      'quality',
      'communication',
      'overall'
    ],
    default: 'overall'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

FeedbackSchema.index({ userId: 1 });
FeedbackSchema.index({ reportId: 1 });

module.exports = mongoose.model('Feedback', FeedbackSchema);