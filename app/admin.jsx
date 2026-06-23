import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  StyleSheet,
  Alert,
  Modal,
  ActivityIndicator,
  StatusBar,
  Dimensions,
  Image,
  FlatList,
  RefreshControl,
  Switch,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useAuth } from '../contexts/AuthContext';
import {
  getDepartmentReports,
  getReports,
  updateReportStatus as apiUpdateReportStatus,
  getMessages,
  sendMessage as apiSendMessage,
} from '../services/api';

const { width } = Dimensions.get('window');

// Try to load AsyncStorage
let AsyncStorage = null;
try {
  AsyncStorage = require('@react-native-async-storage/async-storage').default;
} catch (e) {
  console.warn('AsyncStorage not available:', e?.message);
}

// ─────────────────────────────────────────────
// Department → issue category mapping
// ─────────────────────────────────────────────
const DEPT_CATEGORIES = {
  'Public Works Department': ['Roads & Infrastructure', 'Roads', 'Road Maintenance'],
  'Water Supply Department': ['Water Supply', 'Water & Drainage', 'Water'],
  'Electricity Board': ['Electricity & Power', 'Street Lights', 'Electricity', 'Utilities'],
  'Sanitation Department': ['Sanitation & Waste', 'Waste Management', 'Sanitation', 'Sanitat'],
  'Traffic Management': ['Traffic', 'Traffic Management'],
  'Parks & Recreation': ['Parks & Recreation', 'Parks'],
  'Municipal Office': ['General', 'Municipal', 'Other'],
};

// ─────────────────────────────────────────────
// Sample reports
// ─────────────────────────────────────────────
const SAMPLE_REPORTS = [
  {
    id: 'CIVIC-2023-001',
    title: 'Pothole on Main Street',
    description: 'Large pothole near the intersection causing traffic issues',
    category: 'Roads & Infrastructure',
    locationText: 'Main Street, Downtown',
    status: 'In Progress',
    priority: 'high',
    time: '2 hours ago',
    department: 'Public Works Department',
    latitude: 23.6345,
    longitude: 85.3803,
    deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    assignedAt: new Date().toISOString(),
    completionPhoto: null,
    workDescription: null,
    completedBy: null,
    completionDate: null,
  },
  {
    id: 'CIVIC-2023-002',
    title: 'Broken Street Light',
    description: 'Street light not working on Oak Avenue',
    category: 'Electricity & Power',
    locationText: 'Oak Avenue, Residential Area',
    status: 'Submitted',
    priority: 'medium',
    time: '1 day ago',
    department: 'Electricity Board',
    latitude: 23.64,
    longitude: 85.39,
    deadline: null,
    assignedAt: null,
    completionPhoto: null,
    workDescription: null,
    completedBy: null,
    completionDate: null,
  },
  {
    id: 'CIVIC-2023-003',
    title: 'Garbage Not Collected',
    description: 'Garbage has not been collected for 3 days',
    category: 'Sanitation & Waste',
    locationText: 'Maple Street, Suburb',
    status: 'Resolved',
    priority: 'low',
    time: '3 days ago',
    department: 'Sanitation Department',
    latitude: 23.63,
    longitude: 85.37,
    deadline: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    assignedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    completionPhoto: 'https://via.placeholder.com/200',
    workDescription: 'Garbage collected and area cleaned',
    completedBy: 'Sanitation Department',
    completionDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'CIVIC-2023-004',
    title: 'Water Pipe Leakage',
    description: 'Continuous water leakage near junction causing road damage',
    category: 'Water Supply',
    locationText: 'North Zone, Junction Road',
    status: 'Submitted',
    priority: 'high',
    time: '5 hours ago',
    department: 'Water Supply Department',
    latitude: 23.645,
    longitude: 85.385,
    deadline: null,
    assignedAt: null,
    completionPhoto: null,
    workDescription: null,
    completedBy: null,
    completionDate: null,
  },
  {
    id: 'CIVIC-2023-005',
    title: 'Traffic Signal Malfunction',
    description: 'Traffic signal stuck on red at busy intersection',
    category: 'Traffic',
    locationText: 'Central Crossing, Market Area',
    status: 'In Progress',
    priority: 'high',
    time: '3 hours ago',
    department: 'Traffic Management',
    latitude: 23.638,
    longitude: 85.376,
    deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    assignedAt: new Date().toISOString(),
    completionPhoto: null,
    workDescription: null,
    completedBy: null,
    completionDate: null,
  },
  {
    id: 'CIVIC-2023-006',
    title: 'Park Bench Damaged',
    description: 'Broken bench in the children play area',
    category: 'Parks & Recreation',
    locationText: 'City Park, West End',
    status: 'Submitted',
    priority: 'low',
    time: '2 days ago',
    department: 'Parks & Recreation',
    latitude: 23.641,
    longitude: 85.381,
    deadline: null,
    assignedAt: null,
    completionPhoto: null,
    workDescription: null,
    completedBy: null,
    completionDate: null,
  },
];

// ─────────────────────────────────────────────
// Sample Messages
// ─────────────────────────────────────────────
const SAMPLE_MESSAGES = [
  {
    id: 'msg_1',
    department: 'Public Works Department',
    title: 'Road Repair Update',
    message: 'The road repair on Main Street has been completed. Please verify and close the ticket.',
    priority: 'high',
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    read: false,
    type: 'work_completion',
    reportId: 'CIVIC-2023-001',
  },
  {
    id: 'msg_2',
    department: 'Electricity Board',
    title: 'Power Outage Report',
    message: 'Multiple power outages reported in the Oak Avenue area. Crew dispatched.',
    priority: 'medium',
    timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    read: false,
    type: 'assignment',
    reportId: 'CIVIC-2023-002',
  },
  {
    id: 'msg_3',
    department: 'Super Admin',
    title: 'Deadline Missed Alert',
    message: '⚠️ Public Works Department has missed the deadline for issue CIVIC-2023-001. Please take immediate action.',
    priority: 'high',
    timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    read: false,
    type: 'deadline_alert',
    reportId: 'CIVIC-2023-001',
  },
];

// ─────────────────────────────────────────────
// Utility helpers
// ─────────────────────────────────────────────
const priorityColor = (p = '') => {
  if (p === 'high') return { bg: 'rgba(231,76,60,0.15)', text: '#e74c3c' };
  if (p === 'medium') return { bg: 'rgba(243,156,18,0.15)', text: '#f39c12' };
  return { bg: 'rgba(46,204,113,0.15)', text: '#2ecc71' };
};

const statusColor = (s = '') => {
  const l = s.toLowerCase();
  if (l === 'submitted') return { bg: 'rgba(231,76,60,0.15)', text: '#e74c3c' };
  if (l === 'in progress' || l === 'assigned') return { bg: 'rgba(243,156,18,0.15)', text: '#f39c12' };
  if (l === 'resolved') return { bg: 'rgba(46,204,113,0.15)', text: '#2ecc71' };
  if (l === 'rejected') return { bg: 'rgba(149,165,166,0.25)', text: '#7f8c8d' };
  return { bg: 'rgba(149,165,166,0.25)', text: '#7f8c8d' };
};

const categoryIcon = (cat = '') => {
  const c = cat.toLowerCase();
  if (c.includes('road')) return 'construct';
  if (c.includes('water')) return 'water';
  if (c.includes('electric') || c.includes('light')) return 'flash';
  if (c.includes('sanit') || c.includes('waste')) return 'trash';
  if (c.includes('traffic')) return 'car';
  if (c.includes('park')) return 'leaf';
  return 'alert-circle';
};

const getStatusIcon = (status) => {
  const s = status.toLowerCase();
  if (s === 'submitted') return 'time';
  if (s === 'in progress' || s === 'assigned') return 'sync';
  if (s === 'resolved') return 'checkmark-circle';
  if (s === 'rejected') return 'close-circle';
  return 'help-circle';
};

const inferDepartment = (report) => {
  if (report.department) return report.department;
  const cat = (report.category || '').toLowerCase();
  if (cat.includes('road')) return 'Public Works Department';
  if (cat.includes('water')) return 'Water Supply Department';
  if (cat.includes('electric') || cat.includes('light')) return 'Electricity Board';
  if (cat.includes('sanit') || cat.includes('waste')) return 'Sanitation Department';
  if (cat.includes('traffic')) return 'Traffic Management';
  if (cat.includes('park')) return 'Parks & Recreation';
  return 'Municipal Office';
};

const formatTimeAgo = (timestamp) => {
  const now = new Date();
  const time = new Date(timestamp);
  const diffInSeconds = Math.floor((now - time) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return Math.floor(diffInSeconds / 60) + 'm ago';
  if (diffInSeconds < 86400) return Math.floor(diffInSeconds / 3600) + 'h ago';
  return Math.floor(diffInSeconds / 86400) + 'd ago';
};

const getDeadlineStatus = (deadline) => {
  if (!deadline) return null;
  const now = Date.now();
  const due = Date.parse(deadline);
  const diff = due - now;
  if (diff < 0) return 'overdue';
  if (diff < 24 * 60 * 60 * 1000) return 'today';
  if (diff < 3 * 24 * 60 * 60 * 1000) return 'soon';
  return 'ok';
};

// ─────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────
const AdminDashboard = () => {
  const router = useRouter();
  const { admin: authAdmin, logout } = useAuth();

  // State
  const [activePage, setActivePage] = useState('dashboard');
  const [adminDepartment, setAdminDepartment] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminRole, setAdminRole] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [allReports, setAllReports] = useState([]);
  const [messages, setMessages] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [showMessageDetail, setShowMessageDetail] = useState(false);

  // Completion form state
  const [completionPhoto, setCompletionPhoto] = useState(null);
  const [workDescription, setWorkDescription] = useState('');
  const [completionFile, setCompletionFile] = useState(null);

  // New message form states
  const [messageSubject, setMessageSubject] = useState('');
  const [messageContent, setMessageContent] = useState('');
  const [messagePriority, setMessagePriority] = useState('medium');
  const [messageToDepartment, setMessageToDepartment] = useState('');

  // Computed values
  const displayedReports = allReports.filter((r) => {
    if (adminRole === 'superadmin' || adminDepartment === 'Super Admin') return true;
    const allowed = DEPT_CATEGORIES[adminDepartment] || [];
    const rDept = r.department || inferDepartment(r);
    const rCat = (r.category || '').toLowerCase();
    return (
      rDept === adminDepartment ||
      allowed.some((a) => rCat.includes(a.toLowerCase()))
    );
  });

  const displayedMessages = messages.filter((m) => {
    if (adminRole === 'superadmin' || adminDepartment === 'Super Admin') return true;
    return m.department === adminDepartment;
  });

  const unreadCount = displayedMessages.filter((m) => !m.read).length;

  // Profile edit state
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');

  // Map view state
  const [mapRegion, setMapRegion] = useState({
    latitude: 23.6345,
    longitude: 85.3803,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  });
  const [selectedMarker, setSelectedMarker] = useState(null);

  // ── Load admin session & data ──────────────
  useEffect(() => {
    (async () => {
      try {
        // 1. Prefer auth context admin (set by adminLogin)
        if (authAdmin) {
          const dept = authAdmin.department || 'Super Admin';
          const role = authAdmin.role || 'superadmin';
          setAdminDepartment(dept);
          setAdminEmail(authAdmin.email || '');
          setAdminRole(role);
          setAdminName(authAdmin.name || 'Admin User');
          setAdminPhone(authAdmin.phone || '');
          if (role !== 'superadmin') setMessageToDepartment('Super Admin');
          await loadReports(dept, role);
          await loadMessages(dept, role);
          return;
        }

        // 2. Fallback: check AsyncStorage for previously stored admin token
        if (AsyncStorage) {
          const token = await AsyncStorage.getItem('adminToken');
          const storedAdmin = await AsyncStorage.getItem('admin');
          if (token && storedAdmin) {
            const a = JSON.parse(storedAdmin);
            const dept = a.department || 'Super Admin';
            const role = a.role || 'superadmin';
            setAdminDepartment(dept);
            setAdminEmail(a.email || '');
            setAdminRole(role);
            setAdminName(a.name || 'Admin User');
            setAdminPhone(a.phone || '');
            if (role !== 'superadmin') setMessageToDepartment('Super Admin');
            await loadReports(dept, role);
            await loadMessages(dept, role);
            return;
          }
          // No session found → redirect to login
          router.replace('/AdminLogin');
          return;
        }

        // 3. No AsyncStorage either – load sample data for dev/preview
        setAdminDepartment('Super Admin');
        setAdminRole('superadmin');
        setAdminName('Admin User');
        setAllReports(SAMPLE_REPORTS);
        setMessages(SAMPLE_MESSAGES);
      } catch (e) {
        console.warn('Admin init error', e);
        setAllReports(SAMPLE_REPORTS);
        setMessages(SAMPLE_MESSAGES);
      } finally {
        setIsLoading(false);
      }
    })();
  }, [authAdmin]);

  // ── Load reports ──────────────────────────────
  const loadReports = async (dept, role) => {
    try {
      // Try backend API first
      let apiData = null;
      try {
        if (role === 'superadmin' || dept === 'Super Admin') {
          apiData = await getReports();
        } else {
          apiData = await getDepartmentReports({ department: dept });
        }
      } catch (apiErr) {
        console.warn('Admin API loadReports failed, using local cache:', apiErr?.message);
      }

      if (apiData && apiData.reports && apiData.reports.length > 0) {
        const normalized = apiData.reports.map((r) => ({
          ...r,
          id: r.id || r._id,
          locationText: r.locationText || r.location || 'Unknown',
          department: r.department || inferDepartment(r),
          priority: r.priority || 'medium',
          time: r.createdAt ? new Date(r.createdAt).toLocaleDateString() : 'Recently',
          deadline: r.deadline || null,
          assignedAt: r.assignedAt || null,
          completionPhoto: r.completionPhoto || null,
          workDescription: r.workDescription || null,
          completedBy: r.completedBy || null,
          completionDate: r.completionDate || null,
        }));
        setAllReports(normalized);
        // Cache locally for offline fallback
        try {
          if (AsyncStorage) await AsyncStorage.setItem('@civic_reports', JSON.stringify(normalized));
        } catch (_) {}
        return;
      }

      // Fallback: local AsyncStorage cache
      let reports = [];
      if (AsyncStorage) {
        const raw = await AsyncStorage.getItem('@civic_reports');
        if (raw) {
          const parsed = JSON.parse(raw);
          reports = parsed.map((r) => ({
            ...r,
            locationText: r.locationText || r.location || 'Unknown',
            department: inferDepartment(r),
            priority: r.priority || 'medium',
            time: r.time || 'Recently',
            deadline: r.deadline || null,
            assignedAt: r.assignedAt || null,
            completionPhoto: r.completionPhoto || null,
            workDescription: r.workDescription || null,
            completedBy: r.completedBy || null,
            completionDate: r.completionDate || null,
          }));
        }
      }
      setAllReports(reports.length > 0 ? reports : SAMPLE_REPORTS);
    } catch (e) {
      console.warn('loadReports error', e);
      setAllReports(SAMPLE_REPORTS);
    }
  };

  // ── Load messages ──────────────────────────────
  const loadMessages = async (dept, role) => {
    try {
      // Try backend API first
      let apiMsgs = null;
      try {
        const msgData = await getMessages();
        if (msgData && msgData.messages && msgData.messages.length > 0) {
          apiMsgs = msgData.messages;
        }
      } catch (apiErr) {
        console.warn('Admin API loadMessages failed, using local cache:', apiErr?.message);
      }

      if (apiMsgs) {
        const mapped = apiMsgs.map((m) => ({
          ...m,
          id: m._id || m.id,
          timestamp: m.createdAt || m.timestamp || new Date().toISOString(),
          read: m.read || false,
        }));
        mapped.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setMessages(mapped);
        return;
      }

      // Fallback: AsyncStorage cached messages
      let allMessages = [];
      if (AsyncStorage) {
        const deptNotifs = await AsyncStorage.getItem('departmentNotifications');
        if (deptNotifs) allMessages = JSON.parse(deptNotifs);
        const adminNotifs = await AsyncStorage.getItem('adminNotifications');
        if (adminNotifs) {
          const parsed = JSON.parse(adminNotifs);
          const ids = new Set(allMessages.map((m) => m.id));
          parsed.forEach((m) => { if (!ids.has(m.id)) allMessages.push(m); });
        }
      }
      if (allMessages.length === 0) allMessages = SAMPLE_MESSAGES;
      allMessages.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setMessages(allMessages);
    } catch (e) {
      console.warn('loadMessages error', e);
      setMessages(SAMPLE_MESSAGES);
    }
  };

  // ── Save data ──────────────────────────────────
  const saveReports = async (reports) => {
    try {
      if (AsyncStorage) {
        await AsyncStorage.setItem('@civic_reports', JSON.stringify(reports));
        await AsyncStorage.setItem('allReports', JSON.stringify(reports));
      }
    } catch (e) {
      console.warn('saveReports error', e);
    }
  };

  const saveMessages = async (msgs) => {
    try {
      if (AsyncStorage) {
        await AsyncStorage.setItem('departmentNotifications', JSON.stringify(msgs));
        await AsyncStorage.setItem('adminNotifications', JSON.stringify(msgs));
      }
    } catch (e) {
      console.warn('saveMessages error', e);
    }
  };

  // ── Refresh ──────────────────────────────────
  const onRefresh = async () => {
    setRefreshing(true);
    await loadReports(adminDepartment, adminRole);
    await loadMessages(adminDepartment, adminRole);
    setRefreshing(false);
  };

  // ── Update report status ──────────────────────
  const updateReportStatus = async (reportId, newStatus, completionData = null) => {
    // Optimistically update local state
    const updated = allReports.map((r) => {
      if (r.id === reportId) {
        const updates = { ...r, status: newStatus };
        if (newStatus === 'In Progress' && !r.assignedAt) {
          updates.assignedAt = new Date().toISOString();
          updates.deadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
        }
        if (newStatus === 'Resolved' && completionData) {
          updates.completionPhoto = completionData.photo || r.completionPhoto;
          updates.workDescription = completionData.description || r.workDescription;
          updates.completedBy = adminDepartment;
          updates.completionDate = new Date().toISOString();
        }
        return updates;
      }
      return r;
    });

    setAllReports(updated);
    await saveReports(updated);

    // Sync to backend
    try {
      await apiUpdateReportStatus(reportId, {
        status: newStatus,
        ...(completionData && {
          completionPhoto: completionData.photo,
          workDescription: completionData.description,
        }),
      });
    } catch (apiErr) {
      console.warn('Failed to sync status update to backend:', apiErr?.message);
    }

    // Send notification to super admin for completion
    if (newStatus === 'Resolved' && adminRole !== 'superadmin') {
      await sendCompletionNotification(reportId, completionData);
    }

    // Check for deadline missed
    const report = updated.find((r) => r.id === reportId);
    if (report && report.deadline) {
      const deadlineStatus = getDeadlineStatus(report.deadline);
      if (deadlineStatus === 'overdue' && report.status !== 'Resolved') {
        await sendDeadlineAlert(reportId);
      }
    }

    Alert.alert('Updated', `Issue status changed to "${newStatus}"`);
    setShowReportModal(false);
    setSelectedReport(null);
    setShowCompletionModal(false);
    setCompletionPhoto(null);
    setWorkDescription('');
  };

  // ── Send completion notification to super admin ──
  const sendCompletionNotification = async (reportId, completionData) => {
    const report = allReports.find((r) => r.id === reportId);
    if (!report) return;

    const newMessage = {
      id: 'msg_' + Date.now(),
      department: 'Super Admin',
      title: `✅ Work Completed: ${report.title}`,
      message: `Work has been completed for issue "${report.title}" by ${adminDepartment}.`,
      detailedMessage: `Issue Details:\n• ID: ${reportId}\n• Title: ${report.title}\n• Location: ${report.locationText}\n• Department: ${adminDepartment}\n• Work Description: ${completionData?.description || 'Work completed'}\n\nCompletion Photo: ${completionData?.photo ? '✓ Attached' : 'Not attached'}`,
      priority: 'high',
      timestamp: new Date().toISOString(),
      read: false,
      type: 'work_completion',
      reportId: reportId,
      completionPhoto: completionData?.photo || null,
      workDescription: completionData?.description || '',
    };

    const updatedMessages = [...messages, newMessage];
    setMessages(updatedMessages);
    await saveMessages(updatedMessages);

    // Also send to citizen
    await sendCitizenNotification(reportId, `✅ Your issue "${report.title}" has been resolved by ${adminDepartment}. Work completed.`);
  };

  // ── Send deadline alert to super admin ──
  const sendDeadlineAlert = async (reportId) => {
    const report = allReports.find((r) => r.id === reportId);
    if (!report) return;

    const deadlineMessage = {
      id: 'msg_' + Date.now(),
      department: 'Super Admin',
      title: `⏰ DEADLINE MISSED: ${report.title}`,
      message: `⚠️ ${report.department || 'Department'} has missed the deadline for issue "${report.title}".`,
      detailedMessage: `Issue Details:\n• ID: ${reportId}\n• Title: ${report.title}\n• Location: ${report.locationText}\n• Department: ${report.department || 'Unassigned'}\n• Deadline: ${new Date(report.deadline).toLocaleDateString()}\n• Status: ${report.status}\n\nPlease take immediate action.`,
      priority: 'high',
      timestamp: new Date().toISOString(),
      read: false,
      type: 'deadline_alert',
      reportId: reportId,
    };

    const updatedMessages = [...messages, deadlineMessage];
    setMessages(updatedMessages);
    await saveMessages(updatedMessages);

    // Send to citizen
    await sendCitizenNotification(reportId, `⚠️ Alert: Your issue "${report.title}" is overdue. We are prioritizing its resolution.`);
  };

  // ── Send citizen notification ──
  const sendCitizenNotification = async (reportId, message) => {
    try {
      let citizenNotifs = await AsyncStorage.getItem('citizenNotifications');
      let notifs = citizenNotifs ? JSON.parse(citizenNotifs) : [];

      notifs.push({
        id: 'notif_' + Date.now(),
        reportId: reportId,
        message: message,
        type: 'admin_update',
        time: new Date().toISOString(),
        read: false,
      });

      await AsyncStorage.setItem('citizenNotifications', JSON.stringify(notifs));
    } catch (e) {
      console.warn('sendCitizenNotification error', e);
    }
  };

  // ── Send message to department ──
  const sendMessage = async (toDepartment, subject, content, priority = 'medium') => {
    const newMessage = {
      id: 'msg_' + Date.now(),
      department: toDepartment,
      title: subject,
      message: content,
      priority: priority,
      timestamp: new Date().toISOString(),
      read: false,
      type: 'admin_message',
      fromAdmin: adminEmail,
    };

    const updatedMessages = [...messages, newMessage];
    setMessages(updatedMessages);
    await saveMessages(updatedMessages);

    Alert.alert('Sent', 'Message sent successfully!');
    setShowMessageModal(false);
  };

  // ── Mark message as read ──
  const markMessageRead = async (messageId) => {
    const updated = messages.map((m) =>
      m.id === messageId ? { ...m, read: true } : m
    );
    setMessages(updated);
    await saveMessages(updated);
  };

  // ── Handle sending message ──
  const handleSendMessage = () => {
    const targetDept = adminRole === 'superadmin' ? messageToDepartment : 'Super Admin';
    if (!targetDept.trim()) {
      Alert.alert('Error', 'Please specify a target department.');
      return;
    }
    if (!messageSubject.trim() || !messageContent.trim()) {
      Alert.alert('Error', 'Please fill in subject and content.');
      return;
    }
    sendMessage(targetDept, messageSubject, messageContent, messagePriority);
    setMessageSubject('');
    setMessageContent('');
    setMessagePriority('medium');
  };

  // ── Pick image for completion ──
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera roll permissions to upload photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled) {
      setCompletionPhoto(result.assets[0].uri);
      setCompletionFile(result.assets[0]);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera permissions to take photos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled) {
      setCompletionPhoto(result.assets[0].uri);
      setCompletionFile(result.assets[0]);
    }
  };

  // ── Handle work completion submit ──
  const submitWorkCompletion = () => {
    if (!workDescription.trim()) {
      Alert.alert('Required', 'Please provide a work description.');
      return;
    }

    if (!completionPhoto) {
      Alert.alert('Required', 'Please attach a completion photo.');
      return;
    }

    updateReportStatus(selectedReport.id, 'Resolved', {
      photo: completionPhoto,
      description: workDescription,
    });
  };

  // ── Handle logout ──
  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            if (AsyncStorage) {
              await AsyncStorage.removeItem('adminLoggedIn');
              await AsyncStorage.removeItem('adminEmail');
              await AsyncStorage.removeItem('adminDepartment');
              await AsyncStorage.removeItem('adminRole');
              await AsyncStorage.removeItem('adminName');
              await AsyncStorage.removeItem('adminPhone');
            }
          } catch (_) { }
          router.replace('/');
        },
      },
    ]);
  };

  // ── Update profile ──
  const updateProfile = async () => {
    try {
      if (AsyncStorage) {
        await AsyncStorage.setItem('adminName', editName);
        await AsyncStorage.setItem('adminPhone', editPhone);
      }
      setAdminName(editName);
      setAdminPhone(editPhone);
      Alert.alert('Success', 'Profile updated successfully!');
      setShowProfileModal(false);
    } catch (e) {
      Alert.alert('Error', 'Failed to update profile.');
    }
  };

  // ── Open profile modal ──
  const openProfileModal = () => {
    setEditName(adminName);
    setEditPhone(adminPhone);
    setEditEmail(adminEmail);
    setShowProfileModal(true);
  };

  // ── Check deadlines periodically ──
  useEffect(() => {
    const interval = setInterval(() => {
      allReports.forEach((report) => {
        if (report.deadline && report.status !== 'Resolved') {
          const status = getDeadlineStatus(report.deadline);
          if (status === 'overdue' && !report.overdueNotified) {
            sendDeadlineAlert(report.id);
            report.overdueNotified = true;
          }
        }
      });
    }, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [allReports]);

  // ── Filtered reports for search ──
  const filteredReports = displayedReports.filter((r) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (r.title || '').toLowerCase().includes(q) ||
      (r.description || '').toLowerCase().includes(q) ||
      (r.locationText || '').toLowerCase().includes(q) ||
      (r.category || '').toLowerCase().includes(q)
    );
  });

  const stats = {
    total: displayedReports.length,
    pending: displayedReports.filter((r) => r.status === 'Submitted').length,
    inProgress: displayedReports.filter((r) => r.status === 'In Progress' || r.status === 'Assigned').length,
    resolved: displayedReports.filter((r) => r.status === 'Resolved').length,
  };

  // ── Render report card ──
  const renderReport = (report, idx) => {
    const pc = priorityColor(report.priority);
    const sc = statusColor(report.status);
    const deadlineStatus = getDeadlineStatus(report.deadline);
    const isOverdue = deadlineStatus === 'overdue' && report.status !== 'Resolved';

    return (
      <TouchableOpacity
        key={report.id || idx}
        style={[styles.reportCard, isOverdue && styles.reportCardOverdue]}
        onPress={() => { setSelectedReport(report); setShowReportModal(true); }}
      >
        <LinearGradient
          colors={['#138E0B', '#0B4DE0']}
          style={styles.reportIcon}
        >
          <Ionicons name={categoryIcon(report.category)} size={20} color="#fff" />
        </LinearGradient>

        <View style={styles.reportBody}>
          <View style={styles.reportTitleRow}>
            <Text style={styles.reportTitle} numberOfLines={1}>
              {report.title}
            </Text>
            <View style={[styles.badge, { backgroundColor: pc.bg }]}>
              <Text style={[styles.badgeText, { color: pc.text }]}>
                {(report.priority || 'med').toUpperCase()}
              </Text>
            </View>
          </View>

          <Text style={styles.reportDesc} numberOfLines={2}>
            {report.description}
          </Text>

          <View style={styles.reportMeta}>
            <Ionicons name="location" size={12} color="#9CA3AF" />
            <Text style={styles.metaText}>{report.locationText || 'Unknown'}</Text>
            <Ionicons name="time" size={12} color="#9CA3AF" style={{ marginLeft: 8 }} />
            <Text style={styles.metaText}>{report.time}</Text>
            {isOverdue && (
              <>
                <Ionicons name="alert-circle" size={12} color="#e74c3c" style={{ marginLeft: 8 }} />
                <Text style={[styles.metaText, { color: '#e74c3c' }]}>Overdue</Text>
              </>
            )}
          </View>

          {adminRole === 'superadmin' && (
            <View style={[styles.badge, { backgroundColor: 'rgba(11,77,224,0.12)', alignSelf: 'flex-start', marginTop: 4 }]}>
              <Text style={[styles.badgeText, { color: '#0B4DE0' }]}>
                {report.department || 'Unassigned'}
              </Text>
            </View>
          )}
        </View>

        <View style={[styles.badge, { backgroundColor: sc.bg, alignSelf: 'center' }]}>
          <Text style={[styles.badgeText, { color: sc.text }]}>{report.status}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  // ── Render message item ──
  const renderMessage = (msg, idx) => {
    const pc = priorityColor(msg.priority);
    const isUnread = !msg.read;

    return (
      <TouchableOpacity
        key={msg.id || idx}
        style={[styles.messageCard, isUnread && styles.messageCardUnread]}
        onPress={() => {
          setSelectedMessage(msg);
          markMessageRead(msg.id);
          setShowMessageDetail(true);
        }}
      >
        <View style={styles.messageIcon}>
          {msg.type === 'work_completion' ? (
            <Ionicons name="checkmark-done-circle" size={24} color="#2ecc71" />
          ) : msg.type === 'deadline_alert' ? (
            <Ionicons name="alert-circle" size={24} color="#e74c3c" />
          ) : (
            <Ionicons name="mail" size={24} color="#0B4DE0" />
          )}
        </View>

        <View style={styles.messageBody}>
          <View style={styles.messageHeader}>
            <Text style={styles.messageTitle} numberOfLines={1}>
              {msg.title}
            </Text>
            {isUnread && <View style={styles.unreadDot} />}
          </View>
          <Text style={styles.messagePreview} numberOfLines={2}>
            {msg.message}
          </Text>
          <View style={styles.messageMeta}>
            <Text style={styles.messageDept}>{msg.department}</Text>
            <Text style={styles.messageTime}>{formatTimeAgo(msg.timestamp)}</Text>
            <View style={[styles.badge, { backgroundColor: pc.bg }]}>
              <Text style={[styles.badgeText, { color: pc.text }]}>
                {msg.priority?.toUpperCase()}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // ── Render stats cards ──
  const renderStatsCards = () => (
    <View style={styles.statsGrid}>
      {[
        { label: 'Total', value: stats.total, icon: 'document-text', color: '#138E0B' },
        { label: 'Pending', value: stats.pending, icon: 'alert-circle', color: '#e74c3c' },
        { label: 'In Progress', value: stats.inProgress, icon: 'time', color: '#f39c12' },
        { label: 'Resolved', value: stats.resolved, icon: 'checkmark-circle', color: '#2ecc71' },
      ].map((s) => (
        <View key={s.label} style={styles.statCard}>
          <Ionicons name={s.icon} size={28} color={s.color} />
          <Text style={styles.statValue}>{s.value}</Text>
          <Text style={styles.statLabel}>{s.label}</Text>
        </View>
      ))}
    </View>
  );

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F9FF' }}>
        <ActivityIndicator size="large" color="#138E0B" />
        <Text style={{ marginTop: 12, color: '#6B7280' }}>Loading dashboard…</Text>
      </View>
    );
  }

  // ── Main render ──
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar backgroundColor="#138E0B" barStyle="light-content" />

      <View style={styles.root}>
        {/* ── Sidebar ── */}
        {isSidebarOpen && (
          <TouchableOpacity
            style={styles.overlay}
            onPress={() => setIsSidebarOpen(false)}
            activeOpacity={1}
          />
        )}
        <LinearGradient
          colors={['#138E0B', '#0B4DE0']}
          style={[styles.sidebar, isSidebarOpen && styles.sidebarOpen]}
        >
          <View style={styles.sidebarBrand}>
            <Ionicons name="business" size={32} color="#fff" />
            <Text style={styles.sidebarTitle}>CivicConnect</Text>
            <Text style={styles.sidebarSubtitle}>Government of Jharkhand</Text>
          </View>

          {[
            { page: 'dashboard', icon: 'home', label: 'Dashboard' },
            { page: 'queue', icon: 'list', label: 'Issue Queue' },
            { page: 'reports', icon: 'documents', label: 'All Reports' },
            { page: 'map', icon: 'map', label: 'Map View' },
            { page: 'messages', icon: 'mail', label: 'Messages', badge: unreadCount },
            { page: 'dept', icon: 'business', label: 'Departments', superOnly: true },
            { page: 'analytics', icon: 'stats-chart', label: 'Analytics' },
          ].map((item) => {
            if (item.superOnly && adminRole !== 'superadmin') return null;
            return (
              <TouchableOpacity
                key={item.page}
                style={[styles.navLink, activePage === item.page && styles.navLinkActive]}
                onPress={() => { setActivePage(item.page); setIsSidebarOpen(false); }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <Ionicons name={item.icon} size={20} color="#fff" />
                  <Text style={styles.navLinkText}>{item.label}</Text>
                </View>
                {item.badge > 0 && (
                  <View style={styles.badgeCount}>
                    <Text style={styles.badgeCountText}>{item.badge}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity style={styles.navLink} onPress={handleLogout}>
            <Ionicons name="log-out" size={20} color="#fff" />
            <Text style={styles.navLinkText}>Logout</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.navLink} onPress={openProfileModal}>
            <Ionicons name="person-circle" size={20} color="#fff" />
            <Text style={styles.navLinkText}>My Profile</Text>
          </TouchableOpacity>

          <View style={styles.sidebarUser}>
            <View style={styles.avatarCircle}>
              <Ionicons name="person" size={24} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sidebarName} numberOfLines={1}>{adminName}</Text>
              <Text style={styles.sidebarEmail} numberOfLines={1}>{adminEmail}</Text>
              <Text style={styles.sidebarRole}>
                {adminRole === 'superadmin' ? '👑 Super Admin' : `Dept Admin`}
              </Text>
              {adminRole !== 'superadmin' && (
                <Text style={styles.sidebarDept} numberOfLines={1}>{adminDepartment}</Text>
              )}
            </View>
          </View>
        </LinearGradient>

        {/* ── Main Content ── */}
        <View style={styles.main}>
          {/* Header */}
          <LinearGradient colors={['#fff', '#fff']} style={styles.header}>
            <TouchableOpacity onPress={() => setIsSidebarOpen(!isSidebarOpen)} style={styles.menuBtn}>
              <Ionicons name={isSidebarOpen ? 'close' : 'menu'} size={26} color="#1A3A5F" />
            </TouchableOpacity>

            <Text style={styles.headerTitle}>
              {activePage === 'dashboard' ? 'Dashboard' :
                activePage === 'queue' ? 'Issue Queue' :
                  activePage === 'reports' ? 'All Reports' :
                    activePage === 'map' ? 'Map View' :
                      activePage === 'messages' ? 'Messages' :
                        activePage === 'dept' ? 'Departments' :
                          'Analytics'}
            </Text>

            <TouchableOpacity onPress={openProfileModal} style={styles.profileBtn}>
              <Ionicons name="person-circle" size={28} color="#1A3A5F" />
            </TouchableOpacity>
          </LinearGradient>

          {/* Search Bar */}
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color="#9CA3AF" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search issues…"
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor="#9CA3AF"
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color="#9CA3AF" />
              </TouchableOpacity>
            ) : null}
          </View>

          <ScrollView
            style={styles.content}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
          >
            {/* ── Dashboard ── */}
            {activePage === 'dashboard' && (
              <View>
                <Text style={styles.pageTitle}>
                  Welcome back, {adminName} 👋
                </Text>
                <Text style={styles.pageSubtitle}>
                  {adminRole === 'superadmin'
                    ? 'All Department Overview'
                    : `${adminDepartment} Overview`}
                </Text>
                {renderStatsCards()}

                <View style={styles.quickActions}>
                  <TouchableOpacity
                    style={styles.quickAction}
                    onPress={() => setActivePage('queue')}
                  >
                    <LinearGradient colors={['#138E0B', '#0B4DE0']} style={styles.quickActionIcon}>
                      <Ionicons name="list" size={24} color="#fff" />
                    </LinearGradient>
                    <Text style={styles.quickActionLabel}>View Queue</Text>
                    <Text style={styles.quickActionCount}>{stats.pending} pending</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.quickAction}
                    onPress={() => setActivePage('messages')}
                  >
                    <LinearGradient colors={['#FF9800', '#E68900']} style={styles.quickActionIcon}>
                      <Ionicons name="mail" size={24} color="#fff" />
                    </LinearGradient>
                    <Text style={styles.quickActionLabel}>Messages</Text>
                    <Text style={styles.quickActionCount}>{unreadCount} unread</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.quickAction}
                    onPress={() => setActivePage('map')}
                  >
                    <LinearGradient colors={['#2ecc71', '#27ae60']} style={styles.quickActionIcon}>
                      <Ionicons name="map" size={24} color="#fff" />
                    </LinearGradient>
                    <Text style={styles.quickActionLabel}>Map View</Text>
                    <Text style={styles.quickActionCount}>{displayedReports.length} locations</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.sectionLabel}>Recent Issues</Text>
                {filteredReports.slice(0, 5).map(renderReport)}
                {filteredReports.length === 0 && (
                  <Text style={styles.emptyText}>No issues found for your department.</Text>
                )}
              </View>
            )}

            {/* ── Issue Queue ── */}
            {activePage === 'queue' && (
              <View>
                <Text style={styles.pageTitle}>Pending Issue Queue</Text>
                <Text style={styles.pageSubtitle}>Review and action newly reported issues</Text>
                {filteredReports
                  .filter((r) => r.status === 'Submitted')
                  .map(renderReport)}
                {filteredReports.filter((r) => r.status === 'Submitted').length === 0 && (
                  <Text style={styles.emptyText}>No pending issues. 🎉</Text>
                )}
              </View>
            )}

            {/* ── All Reports ── */}
            {activePage === 'reports' && (
              <View>
                <Text style={styles.pageTitle}>All Reports</Text>
                <Text style={styles.pageSubtitle}>
                  {adminRole === 'superadmin'
                    ? `Showing all ${filteredReports.length} reports across departments`
                    : `Showing ${filteredReports.length} reports for ${adminDepartment}`}
                </Text>
                {filteredReports.map(renderReport)}
                {filteredReports.length === 0 && (
                  <Text style={styles.emptyText}>No reports found.</Text>
                )}
              </View>
            )}

            {/* ── Map View ── */}
            {activePage === 'map' && (
              <View>
                <Text style={styles.pageTitle}>Map View</Text>
                <Text style={styles.pageSubtitle}>
                  {filteredReports.length} issues on the map
                </Text>

                <View style={styles.mapContainer}>
                  <View style={styles.mapPlaceholder}>
                    <Text style={styles.mapPlaceholderText}>🗺️ Map View</Text>
                    <Text style={styles.mapPlaceholderSubtext}>
                      {filteredReports.length} issues marked on map
                    </Text>
                    <View style={styles.mapLegend}>
                      <View style={styles.mapLegendItem}>
                        <View style={[styles.mapLegendDot, { backgroundColor: '#e74c3c' }]} />
                        <Text style={styles.mapLegendText}>High Priority</Text>
                      </View>
                      <View style={styles.mapLegendItem}>
                        <View style={[styles.mapLegendDot, { backgroundColor: '#f39c12' }]} />
                        <Text style={styles.mapLegendText}>Medium Priority</Text>
                      </View>
                      <View style={styles.mapLegendItem}>
                        <View style={[styles.mapLegendDot, { backgroundColor: '#2ecc71' }]} />
                        <Text style={styles.mapLegendText}>Low Priority</Text>
                      </View>
                      <View style={styles.mapLegendItem}>
                        <View style={[styles.mapLegendDot, { backgroundColor: '#3498db' }]} />
                        <Text style={styles.mapLegendText}>Resolved</Text>
                      </View>
                    </View>
                  </View>
                </View>

                <Text style={styles.sectionLabel}>Nearby Issues</Text>
                {filteredReports.slice(0, 5).map(renderReport)}
              </View>
            )}

            {/* ── Messages ── */}
            {activePage === 'messages' && (
              <View>
                <View style={styles.messagesHeader}>
                  <View>
                    <Text style={styles.pageTitle}>Messages</Text>
                    <Text style={styles.pageSubtitle}>
                      {unreadCount} unread messages
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.newMessageBtn}
                    onPress={() => setShowMessageModal(true)}
                  >
                    <Ionicons name="create" size={20} color="#fff" />
                    <Text style={styles.newMessageBtnText}>New</Text>
                  </TouchableOpacity>
                </View>

                {displayedMessages.length === 0 ? (
                  <Text style={styles.emptyText}>No messages yet.</Text>
                ) : (
                  displayedMessages.map(renderMessage)
                )}
              </View>
            )}

            {/* ── Departments ── */}
            {activePage === 'dept' && adminRole === 'superadmin' && (
              <View>
                <Text style={styles.pageTitle}>Department Overview</Text>
                <Text style={styles.pageSubtitle}>Issue distribution across departments</Text>
                {Object.keys(DEPT_CATEGORIES).map((dept) => {
                  const deptReports = allReports.filter((r) => inferDepartment(r) === dept);
                  const pending = deptReports.filter((r) => r.status === 'Submitted').length;
                  const resolved = deptReports.filter((r) => r.status === 'Resolved').length;
                  const overdue = deptReports.filter((r) => {
                    if (!r.deadline || r.status === 'Resolved') return false;
                    return getDeadlineStatus(r.deadline) === 'overdue';
                  }).length;

                  return (
                    <View key={dept} style={styles.deptCard}>
                      <View style={styles.deptCardHeader}>
                        <LinearGradient colors={['#138E0B', '#0B4DE0']} style={styles.deptIcon}>
                          <Ionicons name="business" size={18} color="#fff" />
                        </LinearGradient>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.deptName}>{dept}</Text>
                          <Text style={styles.deptTotal}>{deptReports.length} total issues</Text>
                        </View>
                        {overdue > 0 && (
                          <View style={[styles.badge, { backgroundColor: 'rgba(231,76,60,0.15)' }]}>
                            <Text style={[styles.badgeText, { color: '#e74c3c' }]}>⚠️ {overdue} overdue</Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.deptStats}>
                        <View style={styles.deptStat}>
                          <Text style={[styles.deptStatNum, { color: '#e74c3c' }]}>{pending}</Text>
                          <Text style={styles.deptStatLabel}>Pending</Text>
                        </View>
                        <View style={styles.deptStat}>
                          <Text style={[styles.deptStatNum, { color: '#f39c12' }]}>
                            {deptReports.filter((r) => r.status === 'In Progress').length}
                          </Text>
                          <Text style={styles.deptStatLabel}>In Progress</Text>
                        </View>
                        <View style={styles.deptStat}>
                          <Text style={[styles.deptStatNum, { color: '#2ecc71' }]}>{resolved}</Text>
                          <Text style={styles.deptStatLabel}>Resolved</Text>
                        </View>
                      </View>
                      {deptReports.filter((r) => r.status === 'Submitted').length > 0 && (
                        <TouchableOpacity
                          style={styles.deptAction}
                          onPress={() => {
                            setActivePage('queue');
                            setSearchQuery(dept);
                          }}
                        >
                          <Text style={styles.deptActionText}>View pending issues →</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  );
                })}
              </View>
            )}

            {/* ── Analytics ── */}
            {activePage === 'analytics' && (
              <View>
                <Text style={styles.pageTitle}>Analytics Dashboard</Text>
                <Text style={styles.pageSubtitle}>Performance metrics and insights</Text>

                <View style={styles.analyticsCard}>
                  <Text style={styles.analyticsTitle}>📊 Resolution Rate</Text>
                  <View style={styles.analyticsRow}>
                    <View style={styles.analyticsItem}>
                      <Text style={styles.analyticsValue}>
                        {stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 0}%
                      </Text>
                      <Text style={styles.analyticsLabel}>Resolution Rate</Text>
                    </View>
                    <View style={styles.analyticsItem}>
                      <Text style={styles.analyticsValue}>
                        {stats.total > 0 ? Math.round((stats.inProgress / stats.total) * 100) : 0}%
                      </Text>
                      <Text style={styles.analyticsLabel}>In Progress</Text>
                    </View>
                    <View style={styles.analyticsItem}>
                      <Text style={styles.analyticsValue}>
                        {stats.total > 0 ? Math.round((stats.pending / stats.total) * 100) : 0}%
                      </Text>
                      <Text style={styles.analyticsLabel}>Pending</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.analyticsCard}>
                  <Text style={styles.analyticsTitle}>📈 Category Distribution</Text>
                  {['Roads', 'Sanitation', 'Traffic', 'Utilities', 'Parks', 'Other'].map((cat) => {
                    const count = displayedReports.filter((r) =>
                      (r.category || '').toLowerCase().includes(cat.toLowerCase())
                    ).length;
                    const percentage = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                    return (
                      <View key={cat} style={styles.categoryBar}>
                        <Text style={styles.categoryLabel}>{cat}</Text>
                        <View style={styles.categoryBarTrack}>
                          <View style={[styles.categoryBarFill, { width: `${percentage}%` }]} />
                        </View>
                        <Text style={styles.categoryCount}>{count}</Text>
                      </View>
                    );
                  })}
                </View>

                <View style={styles.analyticsCard}>
                  <Text style={styles.analyticsTitle}>⏰ Deadline Performance</Text>
                  <View style={styles.analyticsRow}>
                    <View style={styles.analyticsItem}>
                      <Text style={[styles.analyticsValue, { color: '#2ecc71' }]}>
                        {displayedReports.filter((r) => {
                          if (!r.deadline || r.status === 'Resolved') return false;
                          return getDeadlineStatus(r.deadline) === 'ok';
                        }).length}
                      </Text>
                      <Text style={styles.analyticsLabel}>On Track</Text>
                    </View>
                    <View style={styles.analyticsItem}>
                      <Text style={[styles.analyticsValue, { color: '#f39c12' }]}>
                        {displayedReports.filter((r) => {
                          if (!r.deadline || r.status === 'Resolved') return false;
                          const status = getDeadlineStatus(r.deadline);
                          return status === 'today' || status === 'soon';
                        }).length}
                      </Text>
                      <Text style={styles.analyticsLabel}>Due Soon</Text>
                    </View>
                    <View style={styles.analyticsItem}>
                      <Text style={[styles.analyticsValue, { color: '#e74c3c' }]}>
                        {displayedReports.filter((r) => {
                          if (!r.deadline || r.status === 'Resolved') return false;
                          return getDeadlineStatus(r.deadline) === 'overdue';
                        }).length}
                      </Text>
                      <Text style={styles.analyticsLabel}>Overdue</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.analyticsCard}>
                  <Text style={styles.analyticsTitle}>📤 Export Data</Text>
                  <View style={styles.exportButtons}>
                    <TouchableOpacity style={styles.exportBtn}>
                      <Ionicons name="document-text" size={20} color="#fff" />
                      <Text style={styles.exportBtnText}>CSV</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportBtn, { backgroundColor: '#27ae60' }]}>
                      <Ionicons name="document" size={20} color="#fff" />
                      <Text style={styles.exportBtnText}>Excel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.exportBtn, { backgroundColor: '#e74c3c' }]}>
                      <Ionicons name="document" size={20} color="#fff" />
                      <Text style={styles.exportBtnText}>PDF</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </View>

      {/* ── Report Detail Modal ── */}
      <Modal
        visible={showReportModal}
        animationType="slide"
        transparent
        onRequestClose={() => { setShowReportModal(false); setSelectedReport(null); }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {selectedReport && (
                <>
                  <View style={styles.modalHeader}>
                    <LinearGradient colors={['#138E0B', '#0B4DE0']} style={styles.modalIcon}>
                      <Ionicons name={categoryIcon(selectedReport.category)} size={24} color="#fff" />
                    </LinearGradient>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalTitle}>{selectedReport.title}</Text>
                      <View style={{ flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                        <View style={[styles.badge, { backgroundColor: statusColor(selectedReport.status).bg }]}>
                          <Text style={[styles.badgeText, { color: statusColor(selectedReport.status).text }]}>
                            {selectedReport.status}
                          </Text>
                        </View>
                        <View style={[styles.badge, { backgroundColor: priorityColor(selectedReport.priority).bg }]}>
                          <Text style={[styles.badgeText, { color: priorityColor(selectedReport.priority).text }]}>
                            {(selectedReport.priority || 'med').toUpperCase()} Priority
                          </Text>
                        </View>
                        {selectedReport.deadline && selectedReport.status !== 'Resolved' && (
                          <View style={[styles.badge, {
                            backgroundColor: getDeadlineStatus(selectedReport.deadline) === 'overdue' ?
                              'rgba(231,76,60,0.15)' : 'rgba(46,204,113,0.15)'
                          }]}>
                            <Text style={[styles.badgeText, {
                              color: getDeadlineStatus(selectedReport.deadline) === 'overdue' ?
                                '#e74c3c' : '#2ecc71'
                            }]}>
                              {getDeadlineStatus(selectedReport.deadline) === 'overdue' ? '⚠️ Overdue' :
                                `Due: ${new Date(selectedReport.deadline).toLocaleDateString()}`}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                    <TouchableOpacity onPress={() => { setShowReportModal(false); setSelectedReport(null); }}>
                      <Ionicons name="close-circle" size={26} color="#9CA3AF" />
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.modalDesc}>{selectedReport.description}</Text>

                  <View style={styles.detailGrid}>
                    {[
                      { label: 'Category', value: selectedReport.category },
                      { label: 'Location', value: selectedReport.locationText },
                      { label: 'Reported', value: selectedReport.time },
                      { label: 'Department', value: selectedReport.department || 'Unassigned' },
                      { label: 'Reference', value: selectedReport.id },
                      ...(selectedReport.deadline ? [{
                        label: 'Deadline',
                        value: new Date(selectedReport.deadline).toLocaleDateString()
                      }] : []),
                      ...(selectedReport.assignedAt ? [{
                        label: 'Assigned',
                        value: new Date(selectedReport.assignedAt).toLocaleDateString()
                      }] : []),
                      ...(selectedReport.completionDate ? [{
                        label: 'Completed',
                        value: new Date(selectedReport.completionDate).toLocaleDateString()
                      }] : []),
                    ].map(({ label, value }) => (
                      <View key={label} style={styles.detailRow}>
                        <Text style={styles.detailLabel}>{label}:</Text>
                        <Text style={styles.detailValue}>{value}</Text>
                      </View>
                    ))}
                  </View>

                  {/* Show completion details if resolved */}
                  {selectedReport.status === 'Resolved' && selectedReport.completionPhoto && (
                    <View style={styles.completionSection}>
                      <Text style={styles.sectionLabel}>✅ Work Completion Details</Text>
                      {selectedReport.completionPhoto && (
                        <Image
                          source={{ uri: selectedReport.completionPhoto }}
                          style={styles.completionImage}
                          resizeMode="cover"
                        />
                      )}
                      {selectedReport.workDescription && (
                        <Text style={styles.completionDesc}>
                          {selectedReport.workDescription}
                        </Text>
                      )}
                      <Text style={styles.completionMeta}>
                        Completed by: {selectedReport.completedBy || 'Unknown'} on {selectedReport.completionDate ? new Date(selectedReport.completionDate).toLocaleDateString() : 'N/A'}
                      </Text>
                    </View>
                  )}

                  {/* Actions - only show if not resolved */}
                  {selectedReport.status !== 'Resolved' && selectedReport.status !== 'Rejected' && (
                    <>
                      <Text style={styles.sectionLabel}>Actions</Text>
                      <View style={styles.actionRow}>
                        <TouchableOpacity
                          style={[styles.actionBtn, { backgroundColor: '#138E0B' }]}
                          onPress={() => updateReportStatus(selectedReport.id, 'In Progress')}
                        >
                          <Ionicons name="arrow-forward-circle" size={16} color="#fff" />
                          <Text style={styles.actionBtnText}>Assign</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.actionBtn, { backgroundColor: '#2ecc71' }]}
                          onPress={() => {
                            setShowCompletionModal(true);
                            setShowReportModal(false);
                          }}
                        >
                          <Ionicons name="checkmark-circle" size={16} color="#fff" />
                          <Text style={styles.actionBtnText}>Complete</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.actionBtn, { backgroundColor: '#e74c3c' }]}
                          onPress={() => {
                            Alert.alert('Reject Issue', 'Are you sure you want to reject this report?', [
                              { text: 'Cancel', style: 'cancel' },
                              {
                                text: 'Reject',
                                style: 'destructive',
                                onPress: () => updateReportStatus(selectedReport.id, 'Rejected'),
                              },
                            ]);
                          }}
                        >
                          <Ionicons name="close-circle" size={16} color="#fff" />
                          <Text style={styles.actionBtnText}>Reject</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.actionBtn, { backgroundColor: '#f39c12' }]}
                          onPress={() => {
                            if (selectedReport.department !== adminDepartment && adminRole !== 'superadmin') {
                              Alert.alert('Not Authorized', 'You can only reassign issues from your department.');
                              return;
                            }
                            // Show department selection
                            const depts = Object.keys(DEPT_CATEGORIES);
                            Alert.alert(
                              'Reassign Department',
                              'Select a department to reassign this issue:',
                              depts.map((d) => ({
                                text: d,
                                onPress: () => {
                                  const updated = allReports.map((r) =>
                                    r.id === selectedReport.id ? { ...r, department: d, status: 'Assigned' } : r
                                  );
                                  setAllReports(updated);
                                  saveReports(updated);
                                  Alert.alert('Reassigned', `Issue reassigned to ${d}`);
                                  setShowReportModal(false);
                                  setSelectedReport(null);
                                },
                              })).concat([{ text: 'Cancel', style: 'cancel' }])
                            );
                          }}
                        >
                          <Ionicons name="sync" size={16} color="#fff" />
                          <Text style={styles.actionBtnText}>Reassign</Text>
                        </TouchableOpacity>
                      </View>
                    </>
                  )}

                  {selectedReport.status === 'Rejected' && (
                    <View style={styles.rejectedNotice}>
                      <Ionicons name="close-circle" size={24} color="#e74c3c" />
                      <Text style={styles.rejectedText}>This report has been rejected.</Text>
                    </View>
                  )}
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ── Work Completion Modal ── */}
      <Modal
        visible={showCompletionModal}
        animationType="slide"
        transparent
        onRequestClose={() => { setShowCompletionModal(false); setShowReportModal(true); }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '90%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Complete Work</Text>
              <TouchableOpacity onPress={() => { setShowCompletionModal(false); setShowReportModal(true); }}>
                <Ionicons name="close-circle" size={26} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <Text style={styles.completionSubtitle}>
              Submit work completion for: {selectedReport?.title}
            </Text>

            {/* Photo upload */}
            <View style={styles.photoUploadSection}>
              <Text style={styles.photoUploadLabel}>Completion Photo</Text>
              <View style={styles.photoUploadActions}>
                <TouchableOpacity style={styles.photoUploadBtn} onPress={takePhoto}>
                  <Ionicons name="camera" size={20} color="#138E0B" />
                  <Text style={styles.photoUploadBtnText}>Camera</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.photoUploadBtn} onPress={pickImage}>
                  <Ionicons name="image" size={20} color="#138E0B" />
                  <Text style={styles.photoUploadBtnText}>Gallery</Text>
                </TouchableOpacity>
              </View>
              {completionPhoto && (
                <View style={styles.photoPreviewContainer}>
                  <Image source={{ uri: completionPhoto }} style={styles.photoPreview} resizeMode="cover" />
                  <TouchableOpacity
                    style={styles.removePhotoBtn}
                    onPress={() => { setCompletionPhoto(null); setCompletionFile(null); }}
                  >
                    <Ionicons name="close-circle" size={24} color="#e74c3c" />
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <Text style={styles.workDescLabel}>Work Description</Text>
            <TextInput
              style={styles.workDescInput}
              placeholder="Describe the work completed..."
              value={workDescription}
              onChangeText={setWorkDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#2ecc71', flex: 1 }]}
                onPress={submitWorkCompletion}
              >
                <Ionicons name="checkmark-circle" size={16} color="#fff" />
                <Text style={styles.actionBtnText}>Submit Completion</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#95a5a6', flex: 1 }]}
                onPress={() => { setShowCompletionModal(false); setShowReportModal(true); }}
              >
                <Text style={styles.actionBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Message Detail Modal ── */}
      <Modal
        visible={showMessageDetail}
        animationType="slide"
        transparent
        onRequestClose={() => { setShowMessageDetail(false); setSelectedMessage(null); }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedMessage && (
              <>
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalTitle}>{selectedMessage.title}</Text>
                    <Text style={styles.messageDetailDept}>{selectedMessage.department}</Text>
                  </View>
                  <TouchableOpacity onPress={() => { setShowMessageDetail(false); setSelectedMessage(null); }}>
                    <Ionicons name="close-circle" size={26} color="#9CA3AF" />
                  </TouchableOpacity>
                </View>

                <View style={styles.messageDetailMeta}>
                  <Text style={styles.messageDetailTime}>{formatTimeAgo(selectedMessage.timestamp)}</Text>
                  <View style={[styles.badge, { backgroundColor: priorityColor(selectedMessage.priority).bg }]}>
                    <Text style={[styles.badgeText, { color: priorityColor(selectedMessage.priority).text }]}>
                      {selectedMessage.priority?.toUpperCase() || 'MEDIUM'}
                    </Text>
                  </View>
                  {selectedMessage.type && (
                    <View style={[styles.badge, { backgroundColor: 'rgba(11,77,224,0.12)' }]}>
                      <Text style={[styles.badgeText, { color: '#0B4DE0' }]}>
                        {selectedMessage.type.replace('_', ' ').toUpperCase()}
                      </Text>
                    </View>
                  )}
                </View>

                <Text style={styles.messageDetailContent}>{selectedMessage.message}</Text>

                {selectedMessage.detailedMessage && (
                  <View style={styles.messageDetailDetails}>
                    <Text style={styles.messageDetailDetailsTitle}>Additional Details:</Text>
                    <Text style={styles.messageDetailDetailsText}>{selectedMessage.detailedMessage}</Text>
                  </View>
                )}

                {selectedMessage.completionPhoto && (
                  <View style={styles.completionSection}>
                    <Text style={styles.sectionLabel}>Completion Photo</Text>
                    <Image
                      source={{ uri: selectedMessage.completionPhoto }}
                      style={styles.completionImage}
                      resizeMode="cover"
                    />
                  </View>
                )}

                {selectedMessage.reportId && (
                  <TouchableOpacity
                    style={styles.viewReportBtn}
                    onPress={() => {
                      const report = allReports.find((r) => r.id === selectedMessage.reportId);
                      if (report) {
                        setShowMessageDetail(false);
                        setSelectedMessage(null);
                        setSelectedReport(report);
                        setShowReportModal(true);
                      } else {
                        Alert.alert('Not Found', 'The associated report could not be found.');
                      }
                    }}
                  >
                    <Text style={styles.viewReportBtnText}>View Related Report →</Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* ── New Message Modal ── */}
      <Modal
        visible={showMessageModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowMessageModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '80%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Send Message</Text>
              <TouchableOpacity onPress={() => setShowMessageModal(false)}>
                <Ionicons name="close-circle" size={26} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <Text style={styles.formLabel}>To Department</Text>
            <View style={styles.formSelect}>
              <TextInput
                style={styles.formInput}
                placeholder="Select department..."
                value={adminRole === 'superadmin' ? messageToDepartment : 'Super Admin'}
                onChangeText={setMessageToDepartment}
                editable={adminRole === 'superadmin'}
              />
            </View>

            <Text style={styles.formLabel}>Subject</Text>
            <TextInput
              style={styles.formInput}
              placeholder="Enter message subject"
              value={messageSubject}
              onChangeText={setMessageSubject}
            />

            <Text style={styles.formLabel}>Message</Text>
            <TextInput
              style={[styles.formInput, styles.formTextArea]}
              placeholder="Enter your message..."
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              value={messageContent}
              onChangeText={setMessageContent}
            />

            <Text style={styles.formLabel}>Priority</Text>
            <View style={styles.prioritySelect}>
              {['low', 'medium', 'high', 'urgent'].map((p) => (
                <TouchableOpacity
                  key={p}
                  style={[styles.priorityOption, messagePriority === p && styles.priorityOptionSelected]}
                  onPress={() => setMessagePriority(p)}
                >
                  <Text style={[styles.priorityOptionText, messagePriority === p && styles.priorityOptionTextSelected]}>
                    {p.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#138E0B', flex: 1 }]}
                onPress={handleSendMessage}
              >
                <Ionicons name="send" size={16} color="#fff" />
                <Text style={styles.actionBtnText}>Send</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#95a5a6', flex: 1 }]}
                onPress={() => setShowMessageModal(false)}
              >
                <Text style={styles.actionBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Profile Modal ── */}
      <Modal
        visible={showProfileModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowProfileModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '80%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>My Profile</Text>
              <TouchableOpacity onPress={() => setShowProfileModal(false)}>
                <Ionicons name="close-circle" size={26} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <View style={styles.profileAvatar}>
              <View style={styles.profileAvatarCircle}>
                <Ionicons name="person" size={50} color="#fff" />
              </View>
              <Text style={styles.profileAvatarName}>{adminName}</Text>
              <Text style={styles.profileAvatarRole}>
                {adminRole === 'superadmin' ? 'Super Administrator' : 'Department Administrator'}
              </Text>
            </View>

            <Text style={styles.formLabel}>Full Name</Text>
            <TextInput
              style={styles.formInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="Enter your name"
            />

            <Text style={styles.formLabel}>Email</Text>
            <TextInput
              style={[styles.formInput, { backgroundColor: '#f5f5f5' }]}
              value={editEmail}
              editable={false}
            />

            <Text style={styles.formLabel}>Phone</Text>
            <TextInput
              style={styles.formInput}
              value={editPhone}
              onChangeText={setEditPhone}
              placeholder="Enter phone number"
              keyboardType="phone-pad"
            />

            <Text style={styles.formLabel}>Department</Text>
            <TextInput
              style={[styles.formInput, { backgroundColor: '#f5f5f5' }]}
              value={adminDepartment}
              editable={false}
            />

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#138E0B', flex: 1 }]}
                onPress={updateProfile}
              >
                <Ionicons name="save" size={16} color="#fff" />
                <Text style={styles.actionBtnText}>Save Changes</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#95a5a6', flex: 1 }]}
                onPress={() => setShowProfileModal(false)}
              >
                <Text style={styles.actionBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default AdminDashboard;

// ─── Styles ───────────────────────────────────
const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F5F9FF',
  },
  root: {
    flex: 1,
    flexDirection: 'row',
  },
  overlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
    zIndex: 10,
  },
  sidebar: {
    width: 280,
    paddingTop: 20,
    paddingBottom: 20,
    position: 'absolute',
    top: 0, bottom: 0, left: -280,
    zIndex: 20,
  },
  sidebarOpen: {
    left: 0,
  },
  sidebarBrand: {
    alignItems: 'center',
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: 16,
    marginBottom: 10,
  },
  sidebarTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 8,
  },
  sidebarSubtitle: {
    color: '#FFD700',
    fontSize: 11,
    marginTop: 4,
  },
  navLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 20,
    marginHorizontal: 10,
    borderRadius: 10,
    gap: 12,
    marginBottom: 4,
  },
  navLinkActive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  navLinkText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500',
    marginLeft: 8,
  },
  badgeCount: {
    backgroundColor: '#e74c3c',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    minWidth: 20,
    alignItems: 'center',
  },
  badgeCountText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  sidebarUser: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
    marginTop: 'auto',
    gap: 10,
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FF9800',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sidebarName: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  sidebarEmail: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
  },
  sidebarRole: {
    color: '#FFD700',
    fontSize: 10,
  },
  sidebarDept: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 9,
  },
  main: {
    flex: 1,
    backgroundColor: '#F5F9FF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4,
    gap: 12,
  },
  menuBtn: {
    padding: 4,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: '#1A3A5F',
  },
  profileBtn: {
    padding: 4,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1A3A5F',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  pageTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A3A5F',
    marginBottom: 4,
  },
  pageSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1A3A5F',
    marginTop: 16,
    marginBottom: 10,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 8,
  },
  statCard: {
    width: (width - 52) / 2,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A3A5F',
    marginVertical: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginVertical: 12,
  },
  quickAction: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  quickActionIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickActionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1A3A5F',
  },
  quickActionCount: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  reportCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    alignItems: 'flex-start',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  reportCardOverdue: {
    borderLeftWidth: 4,
    borderLeftColor: '#e74c3c',
  },
  reportIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  reportBody: {
    flex: 1,
  },
  reportTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  reportTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A3A5F',
    flex: 1,
  },
  reportDesc: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    lineHeight: 17,
  },
  reportMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 4,
    flexWrap: 'wrap',
  },
  metaText: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  emptyText: {
    textAlign: 'center',
    color: '#9CA3AF',
    fontSize: 15,
    marginTop: 40,
    marginBottom: 20,
  },
  // Messages
  messagesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  newMessageBtn: {
    flexDirection: 'row',
    backgroundColor: '#138E0B',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    gap: 6,
  },
  newMessageBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },
  messageCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    alignItems: 'flex-start',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  messageCardUnread: {
    backgroundColor: '#F0F7FF',
    borderLeftWidth: 4,
    borderLeftColor: '#0B4DE0',
  },
  messageIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F9FF',
  },
  messageBody: {
    flex: 1,
  },
  messageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  messageTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A3A5F',
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0B4DE0',
  },
  messagePreview: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
    lineHeight: 17,
  },
  messageMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 8,
    flexWrap: 'wrap',
  },
  messageDept: {
    fontSize: 11,
    color: '#0B4DE0',
    fontWeight: '500',
  },
  messageTime: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  // Departments
  deptCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  deptCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  deptIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deptName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A3A5F',
  },
  deptTotal: {
    fontSize: 12,
    color: '#6B7280',
  },
  deptStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 12,
  },
  deptStat: {
    alignItems: 'center',
  },
  deptStatNum: {
    fontSize: 22,
    fontWeight: '800',
  },
  deptStatLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  deptAction: {
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F5F9FF',
    borderRadius: 8,
    alignItems: 'center',
  },
  deptActionText: {
    color: '#0B4DE0',
    fontSize: 13,
    fontWeight: '500',
  },
  // Analytics
  analyticsCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  analyticsTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1A3A5F',
    marginBottom: 12,
  },
  analyticsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  analyticsItem: {
    alignItems: 'center',
  },
  analyticsValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A3A5F',
  },
  analyticsLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  categoryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1A3A5F',
    width: 80,
  },
  categoryBarTrack: {
    flex: 1,
    height: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 4,
    overflow: 'hidden',
  },
  categoryBarFill: {
    height: '100%',
    backgroundColor: '#138E0B',
    borderRadius: 4,
  },
  categoryCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1A3A5F',
    width: 30,
    textAlign: 'right',
  },
  exportButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#0B4DE0',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  exportBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  modalIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A3A5F',
    flex: 1,
  },
  modalDesc: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 21,
    marginBottom: 16,
  },
  detailGrid: {
    backgroundColor: '#F5F9FF',
    borderRadius: 12,
    padding: 14,
    gap: 8,
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: 'row',
    gap: 8,
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1A3A5F',
    width: 90,
  },
  detailValue: {
    fontSize: 13,
    color: '#4B5563',
    flex: 1,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
    marginTop: 6,
    marginBottom: 20,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  actionBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },
  rejectedNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    backgroundColor: 'rgba(231,76,60,0.1)',
    borderRadius: 10,
    marginTop: 10,
  },
  rejectedText: {
    color: '#e74c3c',
    fontSize: 14,
    fontWeight: '500',
  },
  // Completion
  completionSection: {
    backgroundColor: '#F5F9FF',
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
    marginBottom: 12,
  },
  completionImage: {
    width: '100%',
    height: 200,
    borderRadius: 10,
    marginVertical: 8,
  },
  completionDesc: {
    fontSize: 13,
    color: '#4B5563',
    marginVertical: 6,
    lineHeight: 20,
  },
  completionMeta: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 4,
  },
  completionSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 16,
  },
  photoUploadSection: {
    marginBottom: 16,
  },
  photoUploadLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A3A5F',
    marginBottom: 8,
  },
  photoUploadActions: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  photoUploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F9FF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
  },
  photoUploadBtnText: {
    fontSize: 13,
    color: '#138E0B',
    fontWeight: '500',
  },
  photoPreviewContainer: {
    position: 'relative',
    marginTop: 8,
  },
  photoPreview: {
    width: '100%',
    height: 200,
    borderRadius: 10,
  },
  removePhotoBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 12,
  },
  workDescLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A3A5F',
    marginBottom: 8,
  },
  workDescInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: '#1A3A5F',
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  // Form
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A3A5F',
    marginBottom: 6,
    marginTop: 10,
  },
  formInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: '#1A3A5F',
    backgroundColor: '#fff',
  },
  formTextArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  formSelect: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    overflow: 'hidden',
  },
  prioritySelect: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  priorityOption: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#F5F9FF',
    alignItems: 'center',
  },
  priorityOptionSelected: {
    backgroundColor: '#138E0B',
  },
  priorityOptionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  priorityOptionTextSelected: {
    color: '#fff',
  },
  // Profile
  profileAvatar: {
    alignItems: 'center',
    marginBottom: 20,
  },
  profileAvatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FF9800',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  profileAvatarName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A3A5F',
  },
  profileAvatarRole: {
    fontSize: 13,
    color: '#6B7280',
  },
  // Message Detail
  messageDetailDept: {
    fontSize: 13,
    color: '#0B4DE0',
    fontWeight: '500',
    marginTop: 2,
  },
  messageDetailMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  messageDetailTime: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  messageDetailContent: {
    fontSize: 15,
    color: '#1A3A5F',
    lineHeight: 24,
    marginBottom: 12,
  },
  messageDetailDetails: {
    backgroundColor: '#F5F9FF',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
  },
  messageDetailDetailsTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1A3A5F',
    marginBottom: 6,
  },
  messageDetailDetailsText: {
    fontSize: 13,
    color: '#4B5563',
    lineHeight: 20,
  },
  viewReportBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: '#0B4DE0',
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  viewReportBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  // Map
  mapContainer: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
    minHeight: 300,
  },
  mapPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 250,
    backgroundColor: '#F5F9FF',
    borderRadius: 10,
  },
  mapPlaceholderText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A3A5F',
  },
  mapPlaceholderSubtext: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  mapLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 16,
    justifyContent: 'center',
  },
  mapLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mapLegendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  mapLegendText: {
    fontSize: 11,
    color: '#6B7280',
  },
});