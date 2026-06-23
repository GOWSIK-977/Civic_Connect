import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// =============================================
// ⚠️ USE YOUR LAPTOP'S IP ADDRESS
// Laptop Hotspot IP: 192.168.137.1 (gateway of hotspot)
// Phone IP (Redmi-13C): 192.168.137.95 (DO NOT use this)
// =============================================

// For Expo Go on physical device via Mobile Hotspot - Use laptop's hotspot gateway IP
const API_URL = 'http://192.168.137.1:5000/api';

// For Web browser testing
// const API_URL = 'http://localhost:5000/api';

// For Android Emulator
// const API_URL = 'http://10.0.2.2:5000/api';

// For iOS Simulator
// const API_URL = 'http://localhost:5000/api';

// For Production
// const API_URL = 'https://your-production-api.com/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  timeout: 15000, // 15 second timeout
});

// Request interceptor - Add token to all requests
api.interceptors.request.use(
  async (config) => {
    try {
      // Check for token
      let token = await AsyncStorage.getItem('token');

      // If no token, check for admin token
      if (!token) {
        token = await AsyncStorage.getItem('adminToken');
      }

      // If token exists, add to headers
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        console.log('🔑 Token added to request:', config.url);
      } else {
        console.log('ℹ️ No token found for request:', config.url);
      }

      return config;
    } catch (error) {
      console.error('❌ Request interceptor error:', error);
      return config;
    }
  },
  (error) => {
    console.error('❌ Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors
api.interceptors.response.use(
  (response) => {
    console.log('✅ Response from:', response.config.url, 'Status:', response.status);
    return response;
  },
  async (error) => {
    console.error('❌ Response error:', error);

    // Handle specific error statuses
    if (error.response) {
      // Server responded with error
      const status = error.response.status;
      const message = error.response.data?.message || error.message;

      console.log('Server error:', status, message);

      // Handle 401 Unauthorized - Token expired
      if (status === 401) {
        console.log('⚠️ Token expired or invalid');
        try {
          // Clear stored tokens
          await AsyncStorage.removeItem('token');
          await AsyncStorage.removeItem('user');
          await AsyncStorage.removeItem('adminToken');
          await AsyncStorage.removeItem('admin');

          // Clear headers
          delete api.defaults.headers.common['Authorization'];

          // Navigate to login (will be handled in component)
          console.log('🗑️ Cleared stored tokens');
        } catch (clearError) {
          console.error('❌ Error clearing tokens:', clearError);
        }
      }

      // Handle 403 Forbidden
      if (status === 403) {
        console.log('🚫 Forbidden - Insufficient permissions');
      }

      // Handle 404 Not Found
      if (status === 404) {
        console.log('🔍 Endpoint not found:', error.config.url);
      }

      // Handle 500 Server Error
      if (status >= 500) {
        console.log('💥 Server error:', message);
      }
    } else if (error.request) {
      // Request made but no response
      console.log('📡 No response from server. Check if backend is running.');
      console.log('Request URL:', error.config?.url);
    } else {
      // Error in setting up request
      console.log('❌ Request setup error:', error.message);
    }

    return Promise.reject(error);
  }
);

// Helper functions for common API calls

// Get reports
export const getReports = async () => {
  try {
    const response = await api.get('/reports');
    return response.data;
  } catch (error) {
    console.error('❌ Get reports error:', error);
    throw error;
  }
};

// Get single report
export const getReport = async (reportId) => {
  try {
    const response = await api.get(`/reports/${reportId}`);
    return response.data;
  } catch (error) {
    console.error('❌ Get report error:', error);
    throw error;
  }
};

// Create report
export const createReport = async (reportData) => {
  try {
    const response = await api.post('/reports', reportData);
    return response.data;
  } catch (error) {
    console.error('❌ Create report error:', error);
    throw error;
  }
};

// Update report status
export const updateReportStatus = async (reportId, statusData) => {
  try {
    const response = await api.put(`/reports/${reportId}/status`, statusData);
    return response.data;
  } catch (error) {
    console.error('❌ Update status error:', error);
    throw error;
  }
};

// Get admin dashboard data
export const getAdminDashboard = async () => {
  try {
    const response = await api.get('/admins/dashboard');
    return response.data;
  } catch (error) {
    console.error('❌ Get admin dashboard error:', error);
    throw error;
  }
};

// Get department reports (admin)
export const getDepartmentReports = async (params = {}) => {
  try {
    const queryString = new URLSearchParams(params).toString();
    const url = queryString ? `/admins/reports?${queryString}` : '/admins/reports';
    const response = await api.get(url);
    return response.data;
  } catch (error) {
    console.error('❌ Get department reports error:', error);
    throw error;
  }
};

// Get notifications
export const getNotifications = async () => {
  try {
    const response = await api.get('/notifications');
    return response.data;
  } catch (error) {
    console.error('❌ Get notifications error:', error);
    throw error;
  }
};

// Mark notification as read
export const markNotificationRead = async (notificationId) => {
  try {
    const response = await api.put(`/notifications/${notificationId}/read`);
    return response.data;
  } catch (error) {
    console.error('❌ Mark notification read error:', error);
    throw error;
  }
};

// Send message
export const sendMessage = async (messageData) => {
  try {
    const response = await api.post('/messages', messageData);
    return response.data;
  } catch (error) {
    console.error('❌ Send message error:', error);
    throw error;
  }
};

// Get messages
export const getMessages = async () => {
  try {
    const response = await api.get('/messages');
    return response.data;
  } catch (error) {
    console.error('❌ Get messages error:', error);
    throw error;
  }
};

// Health check
export const checkHealth = async () => {
  try {
    const response = await api.get('/health');
    return response.data;
  } catch (error) {
    console.error('❌ Health check error:', error);
    throw error;
  }
};

export default api;