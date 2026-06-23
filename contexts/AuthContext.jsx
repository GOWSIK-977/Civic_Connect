import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

// =============================================
// ⚠️ USE YOUR LAPTOP'S IP ADDRESS
// Your IP from ipconfig: 10.84.174.1
// =============================================

// For Expo Go on physical device - Use laptop's IP
const API_URL = 'http://10.84.174.1:5000/api';

// For Web browser testing
// const API_URL = 'http://localhost:5000/api';

// For Android Emulator
// const API_URL = 'http://10.0.2.2:5000/api';

// For iOS Simulator
// const API_URL = 'http://localhost:5000/api';

// For Production
// const API_URL = 'https://your-production-api.com/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const storedToken = await AsyncStorage.getItem('token');
      const storedUser = await AsyncStorage.getItem('user');
      
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        setIsAuthenticated(true);
        axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
        console.log('✅ User loaded from storage');
      } else {
        console.log('ℹ️ No stored user found');
      }
    } catch (error) {
      console.error('❌ Load user error:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      console.log('📡 Attempting login to:', `${API_URL}/auth/login`);
      
      const response = await axios.post(`${API_URL}/auth/login`, { 
        email, 
        password 
      });
      
      const { token, user } = response.data;
      
      // Store in AsyncStorage
      await AsyncStorage.setItem('token', token);
      await AsyncStorage.setItem('user', JSON.stringify(user));
      
      // Update state
      setToken(token);
      setUser(user);
      setIsAuthenticated(true);
      
      // Set axios default header
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      console.log('✅ Login successful for:', user.email);
      
      return { success: true, user };
    } catch (error) {
      console.error('❌ Login error:', error);
      
      let errorMessage = 'Login failed. Please try again.';
      if (error.response) {
        // Server responded with error
        errorMessage = error.response.data?.message || errorMessage;
        console.log('Server response:', error.response.data);
      } else if (error.request) {
        // No response from server
        errorMessage = 'Cannot connect to server. Make sure backend is running.';
        console.log('No response from server');
      } else {
        // Request setup error
        errorMessage = error.message || errorMessage;
      }
      
      return { 
        success: false, 
        message: errorMessage 
      };
    }
  };

  const adminLogin = async (email, password) => {
    try {
      console.log('📡 Attempting admin login to:', `${API_URL}/auth/admin/login`);
      
      const response = await axios.post(`${API_URL}/auth/admin/login`, { 
        email, 
        password 
      });
      
      const { token, admin } = response.data;
      
      // Store in AsyncStorage
      await AsyncStorage.setItem('adminToken', token);
      await AsyncStorage.setItem('admin', JSON.stringify(admin));
      
      // Update state
      setToken(token);
      setAdmin(admin);
      setIsAuthenticated(true);
      
      // Set axios default header
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      console.log('✅ Admin login successful for:', admin.email);
      
      return { success: true, admin };
    } catch (error) {
      console.error('❌ Admin login error:', error);
      
      let errorMessage = 'Login failed. Please try again.';
      if (error.response) {
        errorMessage = error.response.data?.message || errorMessage;
        console.log('Server response:', error.response.data);
      } else if (error.request) {
        errorMessage = 'Cannot connect to server. Make sure backend is running.';
        console.log('No response from server');
      } else {
        errorMessage = error.message || errorMessage;
      }
      
      return { 
        success: false, 
        message: errorMessage 
      };
    }
  };

  const register = async (userData) => {
    try {
      console.log('📡 Attempting registration to:', `${API_URL}/auth/register`);
      
      const response = await axios.post(`${API_URL}/auth/register`, userData);
      const { token, user } = response.data;
      
      // Store in AsyncStorage
      await AsyncStorage.setItem('token', token);
      await AsyncStorage.setItem('user', JSON.stringify(user));
      
      // Update state
      setToken(token);
      setUser(user);
      setIsAuthenticated(true);
      
      // Set axios default header
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      console.log('✅ Registration successful for:', user.email);
      
      return { success: true, user };
    } catch (error) {
      console.error('❌ Registration error:', error);
      
      let errorMessage = 'Registration failed. Please try again.';
      if (error.response) {
        errorMessage = error.response.data?.message || errorMessage;
        console.log('Server response:', error.response.data);
      } else if (error.request) {
        errorMessage = 'Cannot connect to server. Make sure backend is running.';
        console.log('No response from server');
      } else {
        errorMessage = error.message || errorMessage;
      }
      
      return { 
        success: false, 
        message: errorMessage 
      };
    }
  };

  const logout = async () => {
    try {
      console.log('📡 Logging out...');
      
      // Remove from AsyncStorage
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('adminToken');
      await AsyncStorage.removeItem('admin');
      
      // Clear state
      setToken(null);
      setUser(null);
      setAdmin(null);
      setIsAuthenticated(false);
      
      // Remove axios header
      delete axios.defaults.headers.common['Authorization'];
      
      console.log('✅ Logout successful');
      
      return { success: true };
    } catch (error) {
      console.error('❌ Logout error:', error);
      return { 
        success: false, 
        message: error.message || 'Logout failed' 
      };
    }
  };

  const checkAuth = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const user = await AsyncStorage.getItem('user');
      
      if (token && user) {
        setToken(token);
        setUser(JSON.parse(user));
        setIsAuthenticated(true);
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ Check auth error:', error);
      return false;
    }
  };

  // Context value
  const value = {
    user,
    admin,
    token,
    loading,
    isAuthenticated,
    login,
    adminLogin,
    register,
    logout,
    setUser,
    setAdmin,
    checkAuth,
    API_URL // Expose API_URL for debugging
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};