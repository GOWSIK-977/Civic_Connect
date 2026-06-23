const Report = require('../models/Report');

// Department mapping for categories
const CATEGORY_DEPARTMENT_MAP = {
  'Roads & Infrastructure': 'Public Works Department',
  'Road Maintenance': 'Public Works Department',
  'Roads': 'Public Works Department',
  'Water Supply & Drainage': 'Water Supply Department',
  'Water Supply': 'Water Supply Department',
  'Water': 'Water Supply Department',
  'Electricity & Power': 'Electricity Board',
  'Electricity': 'Electricity Board',
  'Street Lights': 'Electricity Board',
  'Sanitation & Waste': 'Sanitation Department',
  'Waste Management': 'Sanitation Department',
  'Sanitation': 'Sanitation Department',
  'Traffic & Transport': 'Traffic Management',
  'Traffic': 'Traffic Management',
  'Parks & Public Spaces': 'Parks & Recreation',
  'Parks': 'Parks & Recreation',
  'Other Services': 'Municipal Office',
  'General': 'Municipal Office',
  'Municipal': 'Municipal Office'
};

exports.getDepartmentForCategory = (category) => {
  return CATEGORY_DEPARTMENT_MAP[category] || 'Municipal Office';
};

// Generate report ID
exports.generateReportId = async () => {
  const year = new Date().getFullYear();
  const count = await Report.countDocuments() + 1;
  return `CIVIC-${year}-${String(count).padStart(4, '0')}`;
};

// Format time ago
exports.timeAgo = (date) => {
  const now = new Date();
  const diff = Math.floor((now - new Date(date)) / 1000);
  
  if (diff < 60) return 'Just now';
  if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
  if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
  if (diff < 604800) return Math.floor(diff / 86400) + 'd ago';
  return new Date(date).toLocaleDateString();
};

// Check deadline status
exports.getDeadlineStatus = (deadline) => {
  if (!deadline) return null;
  const now = Date.now();
  const due = new Date(deadline).getTime();
  const diff = due - now;
  
  if (diff < 0) return 'overdue';
  if (diff < 24 * 60 * 60 * 1000) return 'today';
  if (diff < 3 * 24 * 60 * 60 * 1000) return 'soon';
  return 'ok';
};