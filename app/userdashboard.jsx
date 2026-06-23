import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  Modal,
  Platform,
  Dimensions,
  Alert,
  StatusBar,
  Linking,
  AppState
} from 'react-native';
import WebView from 'react-native-webview';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { Camera } from 'expo-camera';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { Ionicons, FontAwesome, MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import { getReports, createReport, getNotifications } from '../services/api';
import axios from 'axios';

const { width, height } = Dimensions.get('window');

// Theme colors from HTML
const THEME = {
  light: {
    primary: '#138E0B',
    primaryDark: '#0C7005',
    secondary: '#0B4DE0',
    secondaryDark: '#0839B0',
    accent: '#FF9800',
    light: '#F5F9FF',
    dark: '#1A3A5F',
    white: '#FFFFFF',
    gray: '#6B7280',
    lightGray: '#E5E7EB',
    gradient: ['#138E0B', '#0B4DE0'],
    gradientDark: ['#0C7005', '#0839B0'],
  },
  dark: {
    primary: '#138E0B',
    light: '#1e293b',
    dark: '#e2e8f0',
    white: '#0f172a',
    gray: '#94a3b8',
    lightGray: '#334155',
    gradient: ['#138E0B', '#0B4DE0'],
    gradientDark: ['#0C7005', '#0839B0'],
  }
};

export default function CivicConnectApp({ onLogout, currentUser }) {
  const router = useRouter();
  const { user: authUser, logout, API_URL } = useAuth();
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [darkMode, setDarkMode] = useState(false);
  const [userName, setUserName] = useState('John Smith');
  const [userRole, setUserRole] = useState('Citizen');
  const [userEmail, setUserEmail] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAvatar, setEditAvatar] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [reports, setReports] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
    latitude: null,
    longitude: null,
    image: null
  });
  const lastLocationRequestIdRef = useRef(0);
  const initialForm = {
    title: '',
    description: '',
    location: '',
    latitude: null,
    longitude: null,
    image: null
  };

  const resetForm = () => {
    try {
      lastLocationRequestIdRef.current = (lastLocationRequestIdRef.current || 0) + 1;
      setFormData(initialForm);
      setLatInput('');
      setLonInput('');
      setSelectedCategory(null);
      setCurrentStep(1);
      setCapturedImage(null);
      setCameraVisible(false);
      setMapRegion({
        latitude: 23.6345,
        longitude: 85.3803,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      });
    } catch (_) {}
  };
  const [cameraPermission, setCameraPermission] = useState(null);
  const [locationPermission, setLocationPermission] = useState(null);
  const [cameraVisible, setCameraVisible] = useState(false);

  const getCameraTypeConst = (key) => {
    try {
      if (Camera && Camera.Constants && Camera.Constants.Type && Camera.Constants.Type[key]) {
        return Camera.Constants.Type[key];
      }
    } catch (e) {}
    return key === 'front' ? 'front' : 'back';
  };

  const [cameraType, setCameraType] = useState(getCameraTypeConst('back'));
  const [capturedImage, setCapturedImage] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [logoutSuccessVisible, setLogoutSuccessVisible] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [showReportDetail, setShowReportDetail] = useState(false);
  const [mapRegion, setMapRegion] = useState({
    latitude: 23.6345,
    longitude: 85.3803,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });
  const prevReportsRef = useRef([]);

  const cameraRef = useRef(null);
  const mapRef = useRef(null);
  const detailMapRef = useRef(null);
  const isMountedRef = useRef(true);

  const [debugLogs, setDebugLogs] = useState([]);
  const pushDebug = (msg) => {
    try {
      setDebugLogs(prev => [ `${new Date().toLocaleTimeString()}: ${msg}`, ...prev ].slice(0, 6));
    } catch (_) {}
  };

  const addNotification = (message) => {
    try {
      setNotifications(prev => [
        { id: Date.now(), message, time: 'Just now', read: false },
        ...prev,
      ]);
    } catch (_) {}
  };

  const normalizeCoord = (v) => {
    if (v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };

  const extractUriFromResult = (result) => {
    if (!result) return null;
    if (result.uri) return result.uri;
    if (result.assets && Array.isArray(result.assets) && result.assets[0] && result.assets[0].uri) return result.assets[0].uri;
    if (result.images && Array.isArray(result.images) && result.images[0] && result.images[0].uri) return result.images[0].uri;
    return null;
  };

  const extractCoordsFromExif = (exif) => {
    if (!exif) return null;
    const tryNumber = (v) => {
      if (v == null) return null;
      if (typeof v === 'number') return v;
      if (typeof v === 'string') {
        const n = Number(v);
        return Number.isFinite(n) ? n : null;
      }
      if (Array.isArray(v) && v.length >= 2) {
        const nums = v.map(x => Number(x)).filter(Number.isFinite);
        if (nums.length === v.length) {
          if (nums.length === 3) {
            return nums[0] + nums[1] / 60 + nums[2] / 3600;
          }
          return nums[0];
        }
      }
      return null;
    };

    let lat = tryNumber(exif.GPSLatitude ?? exif.Latitude ?? exif.latitude ?? exif.gpsLatitude);
    let lng = tryNumber(exif.GPSLongitude ?? exif.Longitude ?? exif.longitude ?? exif.gpsLongitude);
    try {
      if ((exif.GPSLatitudeRef || exif.LatitudeRef) && typeof lat === 'number') {
        const ref = (exif.GPSLatitudeRef || exif.LatitudeRef).toString().toUpperCase();
        if (ref === 'S' || ref === 'W') lat = -Math.abs(lat);
      }
      if ((exif.GPSLongitudeRef || exif.LongitudeRef) && typeof lng === 'number') {
        const ref = (exif.GPSLongitudeRef || exif.LongitudeRef).toString().toUpperCase();
        if (ref === 'W' || ref === 'S') lng = -Math.abs(lng);
      }
    } catch (_) {}

    if (lat != null && lng != null) return { latitude: lat, longitude: lng };
    return null;
  };

  const MEDIA_TYPE_IMAGES = (() => {
    try {
      if (ImagePicker?.MediaType?.Images) {
        return ImagePicker.MediaType.Images;
      }
    } catch (_) {}
    return undefined;
  })();

  const [latInput, setLatInput] = useState(formData.latitude != null ? String(formData.latitude) : '');
  const [lonInput, setLonInput] = useState(formData.longitude != null ? String(formData.longitude) : '');

  useEffect(() => {
    setLatInput(formData.latitude != null ? String(formData.latitude) : '');
    setLonInput(formData.longitude != null ? String(formData.longitude) : '');
  }, [formData.latitude, formData.longitude]);

  useEffect(() => {
    const t = setTimeout(() => {
      const nLat = normalizeCoord(latInput);
      const nLon = normalizeCoord(lonInput);
      if (nLat !== formData.latitude || nLon !== formData.longitude) {
        setFormData(prev => ({ ...prev, latitude: nLat, longitude: nLon }));
      }
    }, 300);
    return () => clearTimeout(t);
  }, [latInput, lonInput]);

  const isValidCoord = (lat, lng) => {
    return normalizeCoord(lat) !== null && normalizeCoord(lng) !== null;
  };

  const buildSafeRegion = (lat, lng, latD = 0.01, lngD = 0.01) => {
    const nLat = normalizeCoord(lat);
    const nLng = normalizeCoord(lng);
    if (nLat === null || nLng === null) return null;
    return {
      latitude: nLat,
      longitude: nLng,
      latitudeDelta: latD,
      longitudeDelta: lngD
    };
  };

  const normalizeReport = (r) => {
    if (!r) return null;
    return {
      ...r,
      latitude: normalizeCoord(r.latitude),
      longitude: normalizeCoord(r.longitude),
    };
  };

  const [isListening, setIsListening] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('en-IN');
  const [listeningTarget, setListeningTarget] = useState(null);
  let Voice = null;
  try {
    const v = require('@react-native-voice/voice');
    Voice = v && (v.default || v);
  } catch (e1) {
    try {
      const v2 = require('react-native-voice');
      Voice = v2 && (v2.default || v2);
    } catch (e2) {
      Voice = null;
    }
  }

  const startVoice = async (target = 'description') => {
    try {
      setListeningTarget(target);
      const lang = selectedLanguage || 'en-IN';
      if (Voice && Voice.onSpeechResults) {
        Voice.start(lang);
        setIsListening(true);
        Voice.onSpeechResults = (e) => {
          const text = (e.value && e.value[0]) || '';
          setFormData(prev => {
            if (target === 'title') {
              const next = (prev.title ? prev.title + ' ' : '') + text;
              return { ...prev, title: next };
            }
            if (target === 'location') {
              const next = (prev.location ? prev.location + ' ' : '') + text;
              return { ...prev, location: next };
            }
            const next = (prev.description ? prev.description + ' ' : '') + text;
            return { ...prev, description: next };
          });
          try { Voice.stop && Voice.stop(); } catch (_) {}
          setIsListening(false);
          setListeningTarget(null);
        };
        Voice.onSpeechError = (err) => {
          setIsListening(false);
          setListeningTarget(null);
        };
        return;
      }

      const SpeechRecognition = global?.webkitSpeechRecognition || global?.SpeechRecognition;
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.lang = lang;
        rec.onresult = (ev) => {
          const text = ev.results[0][0].transcript;
          setFormData(prev => {
            if (target === 'title') {
              const next = (prev.title ? prev.title + ' ' : '') + text;
              return { ...prev, title: next };
            }
            if (target === 'location') {
              const next = (prev.location ? prev.location + ' ' : '') + text;
              return { ...prev, location: next };
            }
            const next = (prev.description ? prev.description + ' ' : '') + text;
            return { ...prev, description: next };
          });
          try { rec.stop && rec.stop(); } catch (_) {}
          setIsListening(false);
          setListeningTarget(null);
        };
        rec.onerror = () => { setIsListening(false); setListeningTarget(null); };
        rec.onend = () => { setIsListening(false); setListeningTarget(null); };
        rec.start();
        setIsListening(true);
      } else {
        Alert.alert('Voice input not available', 'Voice input is not available in this environment.');
      }
    } catch (e) {
      setIsListening(false);
      setListeningTarget(null);
      console.warn('startVoice error', e);
    }
  };

  const stopVoice = async () => {
    try {
      if (Voice && Voice.stop) {
        Voice.stop();
      }
    } catch (_) {}
    setIsListening(false);
    setListeningTarget(null);
  };

  let AsyncStorage = null;
  try {
    AsyncStorage = require('@react-native-async-storage/async-storage').default;
  } catch (e) {
    console.warn('AsyncStorage not available.', e?.message || e);
    AsyncStorage = null;
  }

  useEffect(() => {
    try {
      console.log('DIAGNOSTICS: Camera=', typeof Camera, 'MapView=', typeof MapView, 'LinearGradient=', typeof LinearGradient, 'WebView=', typeof WebView);
    } catch (e) {}
  }, []);

  useEffect(() => {
    (async () => {
      try {
        if (currentPage === 'reportIssue') {
          const perm = await Location.getForegroundPermissionsAsync();
          if (perm && perm.status === 'granted') {
            await getCurrentLocation();
          }
        }
      } catch (_) {}
    })();
  }, [currentPage]);

  useEffect(() => {
    if (!selectedReport) return;
    const norm = normalizeReport(selectedReport);
    if (JSON.stringify(norm) !== JSON.stringify(selectedReport)) {
      setSelectedReport(norm);
      return;
    }

    const r = buildSafeRegion(norm.latitude, norm.longitude, 0.01, 0.01);
    try {
      if (r && mapRef.current && typeof mapRef.current.animateToRegion === 'function') {
        mapRef.current.animateToRegion(r, 500);
      }
    } catch (_) {}
    try {
      if (r && detailMapRef.current && typeof detailMapRef.current.animateToRegion === 'function') {
        detailMapRef.current.animateToRegion(r, 500);
      }
    } catch (_) {}
  }, [selectedReport]);

  useEffect(() => {
    if (!isValidCoord(formData.latitude, formData.longitude)) return;
    const r = buildSafeRegion(formData.latitude, formData.longitude, 0.01, 0.01);
    try {
      if (r && mapRef.current && typeof mapRef.current.animateToRegion === 'function') {
        mapRef.current.animateToRegion(r, 400);
      }
    } catch (err) {
      console.warn('animateToRegion failed', err);
    }
  }, [formData.latitude, formData.longitude]);

  const missingModules = [];
  if (!Camera) missingModules.push('expo-camera');
  if (!MapView) missingModules.push('react-native-maps');
  if (!LinearGradient) missingModules.push('expo-linear-gradient');
  if (!WebView) missingModules.push('react-native-webview');

  if (missingModules.length > 0) {
    return (
      <View style={[styles.container, styles.errorContainer]}>
        <Text style={styles.errorTitle}>Native modules missing</Text>
        <Text style={styles.errorText}>The following native modules are not available or failed to load:</Text>
        {missingModules.map(m => (
          <Text key={m} style={styles.errorModule}>• {m}</Text>
        ))}
        <Text style={styles.errorHint}>Try restarting the bundler (expo start -c) and ensure these packages are installed and linked.</Text>
      </View>
    );
  }

  useEffect(() => {
    isMountedRef.current = true;
    (async () => {
      const { status: cameraStatus } = await Camera.requestCameraPermissionsAsync();
      setCameraPermission(cameraStatus === 'granted');

      const locPerm = await Location.requestForegroundPermissionsAsync();
      if (locPerm && locPerm.status === 'granted') {
        setLocationPermission(true);
      } else {
        setLocationPermission(false);
        Alert.alert(
          'Location permission required',
          'Location access is needed to pin reports on the map. Please enable location permission in your device settings.',
          [
            { text: 'Open Settings', onPress: () => {
              try { Linking.openSettings(); } catch (_) {}
            }},
            { text: 'Cancel', style: 'cancel' }
          ],
          { cancelable: true }
        );
      }

      if (currentUser && currentUser.name) {
        setUserName(currentUser.name);
        setUserRole(currentUser.role || 'Citizen');
      }

      loadUserData();
      await loadReports();
      loadNotifications();
    })();
    return () => { isMountedRef.current = false; };
  }, []);

  // Watch for report status changes and admin completion updates
  useEffect(() => {
    try {
      const prev = Array.isArray(prevReportsRef.current) ? prevReportsRef.current : [];
      const curr = Array.isArray(reports) ? reports : [];
      const prevMap = new Map(prev.map(r => [r.id, { status: (r.status || '').toLowerCase(), completionPhoto: r.completionPhoto }]));
      curr.forEach(r => {
        const id = r?.id;
        const status = (r?.status || '').toLowerCase();
        const before = prevMap.get(id);
        if (id && before) {
          // Check if status changed to resolved with completion photo
          if (before.status !== status && status === 'resolved' && r.completionPhoto) {
            addNotification(`✅ Issue ${id} has been resolved by ${r.completedBy || 'the department'}. View completion details!`);
          }
          // Check if new completion photo was added
          if (status === 'resolved' && r.completionPhoto && !before.completionPhoto) {
            addNotification(`📸 Work completion photo added for issue ${id}. Check it out!`);
          }
        }
      });
      prevReportsRef.current = curr.map(r => ({ 
        id: r.id, 
        status: r.status, 
        completionPhoto: r.completionPhoto 
      }));
    } catch (_) {}
  }, [reports]);

  const loadUserData = async () => {
    // Prefer the authenticated user from context (real backend)
    if (authUser) {
      setUserName((authUser.name || '').trim() || 'Citizen');
      setUserRole(authUser.role || 'Citizen');
      setUserEmail((authUser.email || '').trim());
      setUserPhone((authUser.phone || '').toString());
      if (authUser.avatar) setEditAvatar(authUser.avatar);
      return;
    }
    // Fallback: read from AsyncStorage (offline/guest)
    try {
      if (AsyncStorage) {
        const raw = await AsyncStorage.getItem('currentUser');
        if (raw) {
          const u = JSON.parse(raw);
          setUserName((u?.name || '').trim() || 'Citizen');
          setUserRole((u?.role || 'Citizen'));
          setUserEmail((u?.email || '').trim());
          setUserPhone((u?.phone || '').toString());
          if (u?.avatar) setEditAvatar(u.avatar);
          return;
        }
      }
    } catch (_) {}
    setUserName('Citizen');
    setUserRole('Citizen');
    setUserEmail('');
    setUserPhone('');
  };

  const openProfileEditor = async () => {
    try {
      setEditName(userName || '');
      setEditEmail(userEmail || '');
      setEditPhone(userPhone || '');
      setProfileModalVisible(true);
    } catch (_) {
      setProfileModalVisible(true);
    }
  };

  const pickAvatar = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8
      });
      const cancelled = res && (res.cancelled === true || res.canceled === true);
      const uri = (res?.assets && res.assets[0]?.uri) || res?.uri;
      if (!cancelled && uri) {
        setEditAvatar(uri);
      }
    } catch (e) {
      Alert.alert('Avatar', 'Failed to pick image.');
    }
  };

  const saveProfile = async () => {
    try {
      const updated = {
        name: (editName || '').trim() || userName,
        phone: (editPhone || '').trim() || userPhone,
        avatar: editAvatar || null,
      };
      // Try to persist to backend
      try {
        if (API_URL) {
          await axios.put(`${API_URL}/users/me`, updated);
        }
      } catch (apiErr) {
        console.warn('Profile API update failed, saving locally:', apiErr?.message);
        // Fallback to local storage
        if (AsyncStorage) {
          await AsyncStorage.setItem('currentUser', JSON.stringify({
            id: authUser?.id || 'user_profile',
            name: updated.name,
            email: (editEmail || '').trim() || userEmail,
            phone: updated.phone,
            role: userRole || 'Citizen',
            avatar: updated.avatar,
          }));
        }
      }
      setUserName(updated.name);
      setUserPhone(updated.phone);
      setProfileModalVisible(false);
      Alert.alert('Profile', 'Profile updated successfully.');
    } catch (e) {
      Alert.alert('Error', 'Failed to save profile.');
    }
  };

  const loadReports = () => {
    return (async () => {
      // Try to load from backend API first
      try {
        const data = await getReports();
        if (data && data.reports && data.reports.length > 0) {
          const normalized = data.reports.map(r => ({
            ...r,
            id: r.id || r._id,
            latitude: normalizeCoord(r.latitude),
            longitude: normalizeCoord(r.longitude),
            locationText: r.locationText || r.location || 'Unknown',
            time: r.createdAt ? new Date(r.createdAt).toLocaleDateString() : 'Recently',
            completionPhoto: r.completionPhoto || null,
            workDescription: r.workDescription || null,
            completedBy: r.completedBy || null,
            completionDate: r.completionDate || null,
          }));
          setReports(normalized);
          try { saveReportsToStorage(normalized); } catch (_) {}
          return;
        }
      } catch (apiErr) {
        console.warn('Failed to load reports from API, falling back to local:', apiErr?.message);
      }
      // Fallback: AsyncStorage cached reports
      if (AsyncStorage) {
        try {
          const raw = await AsyncStorage.getItem('@civic_reports');
          if (raw) {
            const parsed = JSON.parse(raw);
            const normalized = (parsed || []).map(r => ({
              ...r,
              latitude: normalizeCoord(r.latitude),
              longitude: normalizeCoord(r.longitude),
              completionPhoto: r.completionPhoto || null,
              workDescription: r.workDescription || null,
              completedBy: r.completedBy || null,
              completionDate: r.completionDate || null,
            }));
            setReports(normalized);
            try { saveReportsToStorage(normalized); } catch (_) {}
            return;
          }
        } catch (e) {
          console.warn('Failed to read persisted reports:', e?.message || e);
        }
      }

      const sampleReports = [
        {
          id: 'CIVIC-2023-1001',
          title: 'Pothole on Main Street',
          description: 'Large pothole near the intersection causing traffic issues',
          category: 'Roads & Infrastructure',
          location: 'Main Street, Downtown',
          status: 'In Progress',
          time: '2 hours ago',
          department: 'Public Works Department',
          latitude: 23.6345,
          longitude: 85.3803,
          completionPhoto: null,
          workDescription: null,
          completedBy: null,
          completionDate: null,
        },
        {
          id: 'CIVIC-2023-1002',
          title: 'Broken Street Light',
          description: 'Street light not working on Oak Avenue',
          category: 'Electricity & Power',
          location: 'Oak Avenue, Residential Area',
          status: 'Submitted',
          time: '1 day ago',
          department: 'Electricity Board',
          latitude: 23.6400,
          longitude: 85.3900,
          completionPhoto: null,
          workDescription: null,
          completedBy: null,
          completionDate: null,
        },
        {
          id: 'CIVIC-2023-1003',
          title: 'Garbage Not Collected',
          description: 'Garbage has not been collected for 3 days in our neighborhood',
          category: 'Sanitation & Waste',
          location: 'Maple Street, Suburb',
          status: 'Resolved',
          time: '3 days ago',
          department: 'Sanitation Department',
          latitude: 23.6300,
          longitude: 85.3700,
          completionPhoto: 'https://via.placeholder.com/400x300/10B981/FFFFFF?text=Completion+Photo',
          workDescription: 'Garbage collected and area cleaned. New bins installed.',
          completedBy: 'Sanitation Department',
          completionDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        }
      ];
      const normalizedSamples = sampleReports.map(r => ({
        ...r,
        latitude: normalizeCoord(r.latitude),
        longitude: normalizeCoord(r.longitude),
        completionPhoto: r.completionPhoto || null,
        workDescription: r.workDescription || null,
        completedBy: r.completedBy || null,
        completionDate: r.completionDate || null,
      }));
      setReports(normalizedSamples);
      try { saveReportsToStorage(normalizedSamples); } catch (_) {}
    })();
  };

  const saveReportsToStorage = async (reportsArray) => {
    if (!AsyncStorage) return;
    try {
      await AsyncStorage.setItem('@civic_reports', JSON.stringify(reportsArray));
    } catch (e) {
      console.warn('Failed to persist reports:', e?.message || e);
    }
  };

  const loadNotifications = async () => {
    try {
      const data = await getNotifications();
      if (data && data.notifications && data.notifications.length > 0) {
        const mapped = data.notifications.map(n => ({
          id: n._id || n.id,
          message: n.message,
          title: n.title,
          time: n.createdAt ? new Date(n.createdAt).toLocaleTimeString() : 'Recently',
          read: n.read || false,
          type: n.type,
          reportId: n.reportId,
        }));
        setNotifications(mapped);
        return;
      }
    } catch (apiErr) {
      console.warn('Failed to load notifications from API:', apiErr?.message);
    }
    // Fallback sample notifications
    const sampleNotifications = [
      {
        id: 1,
        message: 'Your report has been assigned to the department',
        time: '10 minutes ago',
        read: false
      },
      {
        id: 2,
        message: 'New issue reported in your area',
        time: '1 hour ago',
        read: true
      }
    ];
    setNotifications(sampleNotifications);
  };

  const takePicture = async () => {
    try {
      if (cameraRef.current && typeof cameraRef.current.takePictureAsync === 'function') {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
          base64: true,
          exif: true
        });
        pushDebug('native camera captured');
        const exifCoords = extractCoordsFromExif(photo.exif || {});
        if (exifCoords) {
          const nLat = normalizeCoord(exifCoords.latitude);
          const nLng = normalizeCoord(exifCoords.longitude);
          setCapturedImage(photo.uri);
          setFormData(prev => ({ ...prev, image: photo.uri, latitude: nLat, longitude: nLng }));
          setLatInput(nLat != null ? String(nLat) : '');
          setLonInput(nLng != null ? String(nLng) : '');
          try { await getAddressFromCoordinates(nLat, nLng); } catch (_) {}
        } else {
          setCapturedImage(photo.uri);
          setFormData(prev => ({ ...prev, image: photo.uri }));
          try { await getCurrentLocation(); } catch (_) { pushDebug('getCurrentLocation after native photo failed'); }
        }
        setCameraVisible(false);
        return;
      }

      const cameraOptions = { quality: 0.8, exif: true };
      if (MEDIA_TYPE_IMAGES) cameraOptions.mediaTypes = MEDIA_TYPE_IMAGES;
      pushDebug('fallback launchCameraAsync start');
      const result = await ImagePicker.launchCameraAsync(cameraOptions);
      pushDebug('fallback launchCameraAsync returned');
      const cancelled = result && (result.cancelled === true || result.canceled === true);
      const uri = extractUriFromResult(result);
      if (!cancelled && uri) {
        pushDebug('fallback camera: got uri');
        const exifCoords = (result && result.exif) ? extractCoordsFromExif(result.exif) : null;
        if (exifCoords) {
          const nLat = normalizeCoord(exifCoords.latitude);
          const nLng = normalizeCoord(exifCoords.longitude);
          setCapturedImage(uri);
          setFormData(prev => ({ ...prev, image: uri, latitude: nLat, longitude: nLng }));
          setLatInput(nLat != null ? String(nLat) : '');
          setLonInput(nLng != null ? String(nLng) : '');
          try { await getAddressFromCoordinates(nLat, nLng); } catch (_) {}
        } else {
          setCapturedImage(uri);
          setFormData(prev => ({ ...prev, image: uri }));
          try { await getCurrentLocation(); } catch (_) { pushDebug('getCurrentLocation after fallback failed'); }
        }
        setCameraVisible(false);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take picture: ' + (error?.message || error));
    }
  };

  const getCurrentLocation = async () => {
    try {
      const requestId = lastLocationRequestIdRef.current;
      const perm = await Location.getForegroundPermissionsAsync();
      if (!perm || perm.status !== 'granted') {
        const req = await Location.requestForegroundPermissionsAsync();
        if (!req || req.status !== 'granted') {
          setLocationPermission(false);
          return null;
        }
        setLocationPermission(true);
      } else {
        setLocationPermission(true);
      }

      let location = null;
      try { location = await Location.getLastKnownPositionAsync(); } catch (_) { location = null; }

      if (!location || !location.coords || (location.coords && typeof location.coords.accuracy === 'number' && location.coords.accuracy > 100)) {
        try {
          location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.BestForNavigation, maximumAge: 1000, timeout: 10000 });
        } catch (_) {}
      }

      if (!location || !location.coords || (location.coords && typeof location.coords.accuracy === 'number' && location.coords.accuracy > 50)) {
        let best = location;
        let subscription = null;
        try {
          subscription = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Highest, timeInterval: 1000, distanceInterval: 0 }, (loc) => {
            if (loc && loc.coords) {
              if (!best || (loc.coords.accuracy != null && loc.coords.accuracy < (best.coords && best.coords.accuracy ? best.coords.accuracy : Infinity))) {
                best = loc;
              }
            }
          });

          const start = Date.now();
          while ((Date.now() - start) < 8000 && (!best || !best.coords || best.coords.accuracy > 40)) {
            await new Promise(r => setTimeout(r, 500));
          }
        } catch (_) {}
        try { subscription && subscription.remove && subscription.remove(); } catch (_) {}
        if (best && best.coords) location = best;
      }

      if (!location || !location.coords) {
        console.warn('getCurrentLocation: no valid location found');
        return null;
      }

      const { latitude, longitude } = location.coords;
      const nLat = normalizeCoord(latitude);
      const nLng = normalizeCoord(longitude);

      if (requestId !== lastLocationRequestIdRef.current) {
        console.warn('getCurrentLocation: aborted due to reset');
        return null;
      }

      setFormData(prev => ({ ...prev, latitude: nLat, longitude: nLng }));
      setLatInput(nLat != null ? String(nLat) : '');
      setLonInput(nLng != null ? String(nLng) : '');

      try {
        const r = buildSafeRegion(latitude, longitude, 0.01, 0.01);
        if (r && mapRef.current && typeof mapRef.current.animateToRegion === 'function') {
          mapRef.current.animateToRegion(r, 500);
        }
      } catch (_) {}

      getAddressFromCoordinates(nLat, nLng);
      return { latitude: nLat, longitude: nLng };
    } catch (error) {
      console.warn('getCurrentLocation error:', error);
      Alert.alert('Error', 'Failed to get location: ' + (error?.message || error));
      return null;
    }
  };

  const getAddressFromCoordinates = async (lat, lng) => {
    const requestId = lastLocationRequestIdRef.current;
    try {
      let address = await Location.reverseGeocodeAsync({
        latitude: lat,
        longitude: lng
      });
      const fmtLat = (typeof lat === 'number') ? lat.toFixed(6) : lat;
      const fmtLng = (typeof lng === 'number') ? lng.toFixed(6) : lng;
      let addressString = `Lat ${fmtLat}, Lng ${fmtLng}`;

      if (Array.isArray(address) && address.length > 0) {
        const a = address[0] || {};
        const parts = [a.name, a.street, a.district, a.city || a.subregion, a.region, a.postalCode]
          .map(x => (x || '').toString().trim())
          .filter(Boolean);
        if (parts.length > 0) {
          addressString = parts.join(', ');
        }
      }
      if (requestId !== lastLocationRequestIdRef.current) return;
      setFormData(prev => ({
        ...prev,
        location: addressString
      }));
    } catch (error) {
      const fmtLat = (typeof lat === 'number') ? lat.toFixed(6) : lat;
      const fmtLng = (typeof lng === 'number') ? lng.toFixed(6) : lng;
      if (requestId !== lastLocationRequestIdRef.current) return;
      setFormData(prev => ({
        ...prev,
        location: `Lat ${fmtLat}, Lng ${fmtLng}`
      }));
    }
  };

  // Listen for admin completion updates from localStorage
  useEffect(() => {
    const checkForAdminUpdates = async () => {
      if (!AsyncStorage) return;
      try {
        const raw = await AsyncStorage.getItem('@civic_reports');
        if (raw) {
          const parsed = JSON.parse(raw);
          const normalized = (parsed || []).map(r => ({
            ...r,
            latitude: normalizeCoord(r.latitude),
            longitude: normalizeCoord(r.longitude),
            completionPhoto: r.completionPhoto || null,
            workDescription: r.workDescription || null,
            completedBy: r.completedBy || null,
            completionDate: r.completionDate || null,
          }));
          setReports(normalized);
        }
      } catch (e) {
        console.warn('checkForAdminUpdates error:', e);
      }
    };

    // Check for updates every 5 seconds
    const interval = setInterval(checkForAdminUpdates, 5000);
    return () => clearInterval(interval);
  }, []);

  const submitReport = async () => {
    let lat = normalizeCoord(formData.latitude);
    let lng = normalizeCoord(formData.longitude);

    if (lat === null || lng === null) {
      const loc = await getCurrentLocation();
      if (loc) {
        lat = loc.latitude;
        lng = loc.longitude;
      }
    }

    // Try submitting via backend API first
    try {
      const reportPayload = {
        title: formData.title,
        description: formData.description,
        category: selectedCategory,
        location: formData.location || 'Unknown',
        latitude: lat || 0,
        longitude: lng || 0,
        image: formData.image || capturedImage || null,
      };
      const data = await createReport(reportPayload);
      if (data && data.report) {
        const r = data.report;
        const newReport = {
          ...r,
          id: r.id || r._id,
          locationText: r.locationText || r.location || 'Unknown',
          time: 'Just now',
          latitude: normalizeCoord(r.latitude),
          longitude: normalizeCoord(r.longitude),
          completionPhoto: null,
          workDescription: null,
          completedBy: null,
          completionDate: null,
        };
        setReports(prev => {
          const updated = [newReport, ...prev];
          saveReportsToStorage(updated);
          return updated;
        });
        addNotification(`Report ${r.id} submitted successfully. We will keep you updated.`);
        setShowSuccessModal(true);
        resetForm();
        return;
      }
    } catch (apiErr) {
      console.warn('Failed to submit report via API, saving locally:', apiErr?.message);
    }

    // Fallback: save report locally to AsyncStorage
    const reportId = `CIVIC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newReport = {
      id: reportId,
      title: formData.title,
      description: formData.description,
      category: selectedCategory,
      location: formData.location,
      locationText: formData.location,
      latitude: lat,
      longitude: lng,
      status: 'Submitted',
      priority: 'medium',
      time: 'Just now',
      department: getDepartmentForCategory(selectedCategory),
      image: formData.image || capturedImage,
      completionPhoto: null,
      workDescription: null,
      completedBy: null,
      completionDate: null,
    };
    setReports(prev => {
      const updated = [newReport, ...prev];
      saveReportsToStorage(updated);
      return updated;
    });
    addNotification(`Report ${reportId} submitted locally. It will sync when network is available.`);
    setShowSuccessModal(true);
    resetForm();
  };

  const getDepartmentForCategory = (category) => {
    const departments = {
      'Roads & Infrastructure': 'Public Works Department',
      'Water Supply & Drainage': 'Water Supply Department',
      'Electricity & Power': 'Electricity Board',
      'Sanitation & Waste': 'Sanitation Department',
      'Traffic & Transport': 'Traffic Management',
      'Parks & Public Spaces': 'Parks & Recreation',
      'Other Services': 'Municipal Office'
    };
    return departments[category] || 'Municipal Office';
  };

  const centerOnMyLocation = async () => {
    try {
      let loc = await Location.getLastKnownPositionAsync();
      if (!loc) {
        loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.BestForNavigation, timeout: 8000 });
      }
      if (!loc || !loc.coords) throw new Error('Location unavailable');
      const { latitude, longitude } = loc.coords;
      const r = buildSafeRegion(latitude, longitude, 0.02, 0.02);
      if (r && mapRef.current && typeof mapRef.current.animateToRegion === 'function') {
        mapRef.current.animateToRegion(r, 500);
      }
    } catch (e) {
      Alert.alert('Location', 'Unable to center map on your location: ' + (e?.message || e));
    }
  };

  const getCategoryIconInfo = (category) => {
    if (!category) return { family: 'MaterialCommunityIcons', name: 'alert-circle' };
    if (category.includes('Road')) return { family: 'MaterialCommunityIcons', name: 'road' };
    if (category.includes('Water')) return { family: 'MaterialCommunityIcons', name: 'water' };
    if (category.includes('Electric')) return { family: 'MaterialCommunityIcons', name: 'flash' };
    if (category.includes('Sanitation') || category.includes('Waste')) return { family: 'MaterialCommunityIcons', name: 'trash-can' };
    if (category.includes('Traffic')) return { family: 'MaterialCommunityIcons', name: 'car' };
    if (category.includes('Park')) return { family: 'MaterialCommunityIcons', name: 'tree' };
    return { family: 'MaterialCommunityIcons', name: 'alert-circle' };
  };

  const Icon = ({ family = 'Ionicons', name, size = 20, color = '#000' }) => {
    if (family === 'Ionicons') return <Ionicons name={name} size={size} color={color} />;
    if (family === 'MaterialIcons') return <MaterialIcons name={name} size={size} color={color} />;
    if (family === 'MaterialCommunityIcons') return <MaterialCommunityIcons name={name} size={size} color={color} />;
    if (family === 'FontAwesome') return <FontAwesome name={name} size={size} color={color} />;
    return null;
  };

  // Render completion details for a report
  const renderCompletionDetails = (report) => {
    if (report.status !== 'Resolved' || !report.completionPhoto) return null;

    return (
      <View style={styles.completionSection}>
        <LinearGradient
          colors={['#10B981', '#059669']}
          style={styles.completionHeader}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <Ionicons name="checkmark-circle" size={20} color="#fff" />
          <Text style={styles.completionHeaderText}>Work Completed ✓</Text>
        </LinearGradient>

        {report.completionPhoto && (
          <View style={styles.completionPhotoContainer}>
            <Image 
              source={{ uri: report.completionPhoto }} 
              style={styles.completionPhoto}
              resizeMode="cover"
            />
            <View style={styles.completionPhotoBadge}>
              <Ionicons name="camera" size={12} color="#fff" />
              <Text style={styles.completionPhotoBadgeText}>Completion Photo</Text>
            </View>
          </View>
        )}

        {report.workDescription && (
          <View style={styles.completionDescription}>
            <Text style={styles.completionLabel}>Work Description:</Text>
            <Text style={styles.completionText}>{report.workDescription}</Text>
          </View>
        )}

        <View style={styles.completionMeta}>
          <View style={styles.completionMetaItem}>
            <Ionicons name="person" size={14} color="#6B7280" />
            <Text style={styles.completionMetaText}>
              Completed by: {report.completedBy || 'Department'}
            </Text>
          </View>
          {report.completionDate && (
            <View style={styles.completionMetaItem}>
              <Ionicons name="calendar" size={14} color="#6B7280" />
              <Text style={styles.completionMetaText}>
                {new Date(report.completionDate).toLocaleDateString()}
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderDashboard = () => (
    <ScrollView style={styles.pageContainer} contentContainerStyle={{ paddingBottom: 140 }}>
      <View style={styles.pageHeader}>
        <View>
          <Text style={styles.pageTitle}>Dashboard</Text>
          <Text style={styles.pageSubtitle}>Overview of civic issues and reports</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ flexDirection: 'row', alignItems: 'center' }}
        >
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => setShowNotifications(v => !v)}
          >
            <Ionicons name="notifications" size={20} color="#1A3A5F" />
            {notifications.filter(n => !n.read).length > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>{notifications.filter(n => !n.read).length}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.primaryIconButton, { marginLeft: 10 } ]}
            onPress={() => {
              try { resetForm(); } catch (_) {}
              setCurrentPage('reportIssue');
            }}
          >
            <Ionicons name="add" size={18} color="#fff" />
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* User Profile card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your Profile</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: '#E5F4EA', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
            <Text style={{ color: '#138E0B', fontWeight: '800', fontSize: 18 }}>
              {(userName || 'C').split(' ').map(p => p[0]).join('').slice(0,2).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1A3A5F' }}>{userName || 'Citizen'}</Text>
            <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>{userRole || 'Citizen'}</Text>
            {!!userEmail && (<Text style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>{userEmail}</Text>)}
            {!!userPhone && (<Text style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>+91 {userPhone}</Text>)}
          </View>
          <TouchableOpacity onPress={openProfileEditor} style={[styles.secondaryButton, { alignSelf: 'flex-start' }]}>
            <Ionicons name="create" size={16} color="#1A3A5F" />
            <Text style={styles.secondaryButtonText}>Edit</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Edit Profile Modal */}
      {profileModalVisible && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setProfileModalVisible(false)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
            <View style={{ width: '95%', maxWidth: 460, backgroundColor: '#fff', borderRadius: 18, overflow: 'hidden', elevation: 16 }}>
              <LinearGradient colors={["#138E0B", "#0B4DE0"]} start={{x:0,y:0}} end={{x:1,y:1}} style={{ paddingVertical: 14, paddingHorizontal: 16 }}>
                <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>Edit Profile</Text>
              </LinearGradient>
              <ScrollView contentContainerStyle={{ padding: 16 }}>
                <View style={{ alignItems: 'center', marginBottom: 16 }}>
                  {editAvatar ? (
                    <Image source={{ uri: editAvatar }} style={{ width: 92, height: 92, borderRadius: 46 }} />
                  ) : (
                    <View style={{ width: 92, height: 92, borderRadius: 46, backgroundColor: '#E5F4EA', alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name="person" color="#138E0B" size={40} />
                    </View>
                  )}
                  <TouchableOpacity onPress={pickAvatar} style={{ marginTop: 10, borderRadius: 12, overflow: 'hidden' }}>
                    <LinearGradient colors={["#E0F2FE","#DCFCE7"]} start={{x:0,y:0}} end={{x:1,y:0}} style={{ paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center' }}>
                      <Ionicons name="image" size={16} color="#1A3A5F" />
                      <Text style={{ color: '#1A3A5F', fontWeight: '700', marginLeft: 8 }}>Change Avatar</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>

                <View style={{ marginBottom: 12 }}>
                  <Text style={styles.label}>Full Name</Text>
                  <TextInput style={styles.input} placeholder="Your full name" value={editName} onChangeText={setEditName} />
                </View>
                <View style={{ marginBottom: 12 }}>
                  <Text style={styles.label}>Email</Text>
                  <TextInput style={styles.input} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" value={editEmail} onChangeText={setEditEmail} />
                </View>
                <View style={{ marginBottom: 12 }}>
                  <Text style={styles.label}>Phone</Text>
                  <TextInput style={styles.input} placeholder="10-digit number" keyboardType="phone-pad" maxLength={10} value={editPhone} onChangeText={setEditPhone} />
                </View>

                <View style={{ flexDirection: 'row', marginTop: 8 }}>
                  <TouchableOpacity onPress={() => setProfileModalVisible(false)} style={{ flex: 1, borderRadius: 12, overflow: 'hidden', marginRight: 8 }}>
                    <LinearGradient colors={["#fee2e2", "#fecaca"]} start={{x:0,y:0}} end={{x:1,y:0}} style={{ paddingVertical: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}>
                      <Ionicons name="close" size={16} color="#991b1b" />
                      <Text style={{ color: '#991b1b', fontWeight: '800', marginLeft: 8 }}>Cancel</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={saveProfile} style={{ flex: 1, borderRadius: 12, overflow: 'hidden', marginLeft: 8 }}>
                    <LinearGradient colors={["#138E0B", "#0B4DE0"]} start={{x:0,y:0}} end={{x:1,y:0}} style={{ paddingVertical: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}>
                      <Ionicons name="save" size={16} color="#fff" />
                      <Text style={{ color: '#fff', fontWeight: '800', marginLeft: 8 }}>Save</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}

      {showNotifications && (
        <View style={styles.notificationsPanel}>
          <View style={styles.notificationsHeader}>
            <Text style={styles.notificationsTitle}>Notifications</Text>
            <View style={{ flexDirection: 'row' }}>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setNotifications(prev => prev.map(n => ({ ...n, read: true })))}
              >
                <Text style={styles.secondaryButtonText}>Mark all read</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.secondaryButton, { marginLeft: 8 }]}
                onPress={() => setShowNotifications(false)}
              >
                <Text style={styles.secondaryButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
          {notifications.length === 0 ? (
            <Text style={styles.emptyText}>No notifications yet.</Text>
          ) : notifications.map(n => (
            <View key={n.id} style={[styles.notificationItem, !n.read && styles.notificationUnread]}> 
              <Ionicons name={n.read ? 'notifications-outline' : 'notifications'} size={16} color={n.read ? '#6B7280' : '#138E0B'} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.notificationText}>{n.message}</Text>
                <Text style={styles.notificationTime}>{n.time || ''}</Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {(() => {
        const totalReports = Array.isArray(reports) ? reports.length : 0;
        const inProgressCount = Array.isArray(reports) ? reports.filter(r => (r?.status || '').toLowerCase() === 'in progress').length : 0;
        const resolvedCount = Array.isArray(reports) ? reports.filter(r => (r?.status || '').toLowerCase() === 'resolved').length : 0;
        const uniqueAreas = Array.isArray(reports) ? new Set(reports.map(r => (r?.location || '').trim()).filter(Boolean)).size : 0;
        return (
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <LinearGradient
                colors={['#3B82F6', '#2563EB']}
                style={styles.statIcon}
              >
                <Ionicons name="warning" size={24} color="#fff" />
              </LinearGradient>
              <View style={styles.statInfo}>
                <Text style={styles.statNumber}>{totalReports}</Text>
                <Text style={styles.statLabel}>Total Reports</Text>
              </View>
            </View>

            <View style={styles.statCard}>
              <LinearGradient
                colors={['#F59E0B', '#D97706']}
                style={styles.statIcon}
              >
                <Ionicons name="time" size={24} color="#fff" />
              </LinearGradient>
              <View style={styles.statInfo}>
                <Text style={styles.statNumber}>{inProgressCount}</Text>
                <Text style={styles.statLabel}>In Progress</Text>
              </View>
            </View>

            <View style={styles.statCard}>
              <LinearGradient
                colors={['#10B981', '#059669']}
                style={styles.statIcon}
              >
                <Ionicons name="checkmark-circle" size={24} color="#fff" />
              </LinearGradient>
              <View style={styles.statInfo}>
                <Text style={styles.statNumber}>{resolvedCount}</Text>
                <Text style={styles.statLabel}>Resolved Issues</Text>
              </View>
            </View>

            <View style={styles.statCard}>
              <LinearGradient
                colors={['#8B5CF6', '#7C3AED']}
                style={styles.statIcon}
              >
                <Ionicons name="location" size={24} color="#fff" />
              </LinearGradient>
              <View style={styles.statInfo}>
                <Text style={styles.statNumber}>{uniqueAreas}</Text>
                <Text style={styles.statLabel}>Local Areas</Text>
              </View>
            </View>
          </View>
        );
      })()}

      {/* Debug overlay */}
      {debugLogs && debugLogs.length > 0 ? (
        <View style={{ position: 'absolute', right: 8, top: 60, backgroundColor: '#000000cc', padding: 8, borderRadius: 6, zIndex: 999 }}>
          <Text style={{ color: '#fff', fontWeight: '700', marginBottom: 6 }}>DBG</Text>
          {debugLogs.map((d, i) => (
            <Text key={i} style={{ color: '#fff', fontSize: 11 }}>{d}</Text>
          ))}
          <Text style={{ color: '#fff', fontSize: 11, marginTop: 6 }}>Mounted: {isMountedRef.current ? 'yes' : 'no'}</Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Recent Reports</Text>
        <View style={{ maxHeight: 320 }}>
          <ScrollView nestedScrollEnabled={true} showsVerticalScrollIndicator={true}>
            {(Array.isArray(reports) ? reports : []).map((report, index) => (
              <TouchableOpacity
                key={`rep-${index}`}
                style={styles.reportItem}
                onPress={() => {
                  setSelectedReport(normalizeReport(report));
                  setShowReportDetail(true);
                }}
              >
                <LinearGradient
                  colors={['#138E0B', '#0B4DE0']}
                  style={styles.reportIcon}
                >
                  {(() => {
                    const info = getCategoryIconInfo(report.category);
                    return <Icon family={info.family} name={info.name} size={20} color="#fff" />;
                  })()}
                </LinearGradient>
                <View style={styles.reportContent}>
                  <Text style={styles.reportTitle}>{report.title}</Text>
                  <Text style={styles.reportDesc} numberOfLines={2}>{report.description}</Text>
                  <View style={styles.reportMeta}>
                    <View style={styles.metaItem}>
                      <Ionicons name="location" size={12} color="#6B7280" />
                      <Text style={styles.metaText}>{report.location}</Text>
                    </View>
                    <View style={styles.metaItem}>
                      <Ionicons name="time" size={12} color="#6B7280" />
                      <Text style={styles.metaText}>{report.time}</Text>
                    </View>
                    <View style={styles.metaItem}>
                      <Ionicons name="business" size={12} color="#6B7280" />
                      <Text style={styles.metaText}>{report.department}</Text>
                    </View>
                  </View>
                  {/* Show completion badge if resolved with photo */}
                  {report.status === 'Resolved' && report.completionPhoto && (
                    <View style={styles.completionBadge}>
                      <Ionicons name="checkmark-circle" size={12} color="#10B981" />
                      <Text style={styles.completionBadgeText}>Completed ✓</Text>
                    </View>
                  )}
                </View>
                {report.image && (
                  <Image source={{ uri: report.image }} style={styles.reportThumb} />
                )}
                <View style={[styles.statusBadge,
                  report.status === 'Submitted' ? styles.statusSubmitted :
                  report.status === 'In Progress' ? styles.statusProgress :
                  styles.statusResolved
                ]}>
                  <Text style={styles.statusText}>{report.status}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      {/* Bottom-placed Logout button */}
      <View style={{ alignItems: 'center', marginBottom: 16 }}>
        <TouchableOpacity
          style={[styles.logoutButton, { alignSelf: 'stretch', justifyContent: 'center' }]}
          onPress={() => {
            setLogoutSuccessVisible(true);
          }}
        >
          <Ionicons name="log-out" size={16} color="#fff" />
          <Text style={styles.buttonText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Logout Success Modal */}
      {logoutSuccessVisible && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setLogoutSuccessVisible(false)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
            <View style={{ width: '90%', maxWidth: 420, backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden', elevation: 12 }}>
              <LinearGradient colors={["#3B82F6", "#2563EB"]} start={{x:0,y:0}} end={{x:1,y:1}} style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 20 }}>
                <Ionicons name="log-out" size={56} color="#fff" />
              </LinearGradient>
              <View style={{ padding: 18, alignItems: 'center' }}>
                <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827', textAlign: 'center' }}>Confirm Logout</Text>
                <Text style={{ fontSize: 13, color: '#4b5563', marginTop: 6, textAlign: 'center' }}>Are you sure you want to sign out?</Text>
                <View style={{ flexDirection: 'row', width: '100%', marginTop: 16 }}>
                  <TouchableOpacity onPress={() => setLogoutSuccessVisible(false)} style={{ flex: 1, borderRadius: 12, overflow: 'hidden', marginRight: 8 }}>
                    <LinearGradient colors={["#e5e7eb","#cbd5e1"]} start={{x:0,y:0}} end={{x:1,y:0}} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12 }}>
                      <Ionicons name="close" size={18} color="#111827" />
                      <Text style={{ color: '#111827', fontWeight: '700', marginLeft: 8 }}>Cancel</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => { try { onLogout && onLogout(); } catch (_) {} try { router.push('/home'); } catch (_) {} setLogoutSuccessVisible(false); }} style={{ flex: 1, borderRadius: 12, overflow: 'hidden', marginLeft: 8 }}>
                    <LinearGradient colors={["#138E0B","#0B4DE0"]} start={{x:0,y:0}} end={{x:1,y:0}} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12 }}>
                      <Ionicons name="log-out" size={18} color="#fff" />
                      <Text style={{ color: '#fff', fontWeight: '700', marginLeft: 8 }}>Logout</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </ScrollView>
  );

  const renderReportIssue = () => (
    <ScrollView style={styles.pageContainer} contentContainerStyle={{ paddingBottom: 140 }}>
      <View style={styles.pageHeader}>
        <View>
          <Text style={styles.pageTitle}>Report a New Issue</Text>
          <Text style={styles.pageSubtitle}>Help improve your community by reporting civic issues</Text>
        </View>
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => setCurrentPage('dashboard')}
        >
          <Ionicons name="arrow-back" size={16} color="#1A3A5F" />
          <Text style={styles.secondaryButtonText}>Back to Dashboard</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <View style={styles.stepIndicator}>
          <View style={styles.stepProgressBar}>
            <View style={[styles.stepProgress, { width: `${((currentStep - 1) / 4) * 100}%` }]} />
          </View>
          {[1, 2, 3, 4, 5].map(step => (
            <View key={step} style={styles.step}>
              <View style={[
                styles.stepNumber,
                currentStep === step && styles.stepActive,
                currentStep > step && styles.stepCompleted
              ]}>
                <Text style={[
                  styles.stepNumberText,
                  (currentStep === step || currentStep > step) && styles.stepNumberActiveText
                ]}>
                  {step}
                </Text>
              </View>
              <Text style={[
                styles.stepLabel,
                (currentStep === step || currentStep > step) && styles.stepLabelActive
              ]}>
                {step === 1 ? 'Category' :
                 step === 2 ? 'Language' :
                 step === 3 ? 'Details' :
                 step === 4 ? 'Location' : 'Review'}
              </Text>
            </View>
          ))}
        </View>

        {currentStep === 1 && (
          <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
              <Text style={styles.stepTitle}>Select Issue Category</Text>
              <Text style={styles.stepSubtitle}>Choose the category that best describes your issue</Text>
            </View>
           
            <View style={styles.categoryGrid}>
              {[
                { name: 'Roads & Infrastructure' },
                { name: 'Water Supply & Drainage' },
                { name: 'Electricity & Power' },
                { name: 'Sanitation & Waste' },
                { name: 'Traffic & Transport' },
                { name: 'Parks & Public Spaces' },
                { name: 'Other Services' }
              ].map((category, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.categoryItem,
                    selectedCategory === category.name && styles.categorySelected
                  ]}
                  onPress={() => {
                    setSelectedCategory(category.name);
                    setTimeout(() => setCurrentStep(2), 500);
                  }}
                >
                  {(() => {
                    const info = getCategoryIconInfo(category.name);
                    return <Icon family={info.family} name={info.name} size={32} color="#138E0B" />;
                  })()}
                  <Text style={styles.categoryText}>{category.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {currentStep === 2 && (
          <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
              <Text style={styles.stepTitle}>Select Your Language</Text>
              <Text style={styles.stepSubtitle}>Choose your preferred language for voice input</Text>
            </View>
           
            <View style={styles.languageGrid}>
              {[
                { code: 'hi-IN', name: 'हिंदी (Hindi)', flag: '🇮🇳' },
                { code: 'en-IN', name: 'English (India)', flag: '🇮🇳' },
                { code: 'mr-IN', name: 'मराठी (Marathi)', flag: '🇮🇳' },
                { code: 'bn-IN', name: 'বাংলা (Bengali)', flag: '🇮🇳' },
                { code: 'ta-IN', name: 'தமிழ் (Tamil)', flag: '🇮🇳' },
                { code: 'te-IN', name: 'తెలుగు (Telugu)', flag: '🇮🇳' },
                { code: 'gu-IN', name: 'ગુજરાતી (Gujarati)', flag: '🇮🇳' },
                { code: 'kn-IN', name: 'ಕನ್ನಡ (Kannada)', flag: '🇮🇳' }
              ].map((language, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.languageItem,
                    selectedLanguage === language.code && { borderColor: '#138E0B', borderWidth: 2, backgroundColor: '#F0FDF4' }
                  ]}
                  onPress={() => { setSelectedLanguage(language.code); setCurrentStep(3); }}
                >
                  <Text style={styles.languageFlag}>{language.flag}</Text>
                  <Text style={styles.languageName}>{language.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
           
            <View style={styles.navigationButtons}>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setCurrentStep(1)}
              >
                <Ionicons name="arrow-back" size={16} color="#1A3A5F" />
                <Text style={styles.secondaryButtonText}>Back</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {currentStep === 3 && (
          <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
              <Text style={styles.stepTitle}>Describe the Issue</Text>
              <Text style={styles.stepSubtitle}>Provide details about the problem you're reporting</Text>
            </View>
           
            <View style={styles.formGroup}>
              <Text style={styles.label}>Issue Title</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TextInput
                  style={[styles.input, { flex: 1, marginRight: 8 }]}
                  placeholder="Enter issue title"
                  value={formData.title}
                  onChangeText={(text) => setFormData({...formData, title: text})}
                  onFocus={() => { if (!(isListening && listeningTarget === 'title')) { startVoice('title'); } }}
                />
                {(Voice || global?.SpeechRecognition || global?.webkitSpeechRecognition) ? (
                  <TouchableOpacity
                    style={[styles.secondaryButton, listeningTarget === 'title' && isListening && { backgroundColor: '#FEE2E2' }]}
                    onPress={() => { if (isListening && listeningTarget === 'title') { stopVoice(); } else { startVoice('title'); } }}
                  >
                    <Ionicons name={(isListening && listeningTarget === 'title') ? 'mic-off' : 'mic'} size={16} color="#1A3A5F" />
                    <Text style={styles.secondaryButtonText}>{(isListening && listeningTarget === 'title') ? 'Stop' : 'Voice'}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
           
            <View style={styles.formGroup}>
              <Text style={styles.label}>Detailed Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Provide detailed description of the issue"
                multiline
                numberOfLines={4}
                value={formData.description}
                onChangeText={(text) => setFormData({...formData, description: text})}
                onFocus={() => { if (!(isListening && listeningTarget === 'description')) { startVoice('description'); } }}
              />
              {(Voice || global?.SpeechRecognition || global?.webkitSpeechRecognition) ? (
                <View style={{ marginTop: 8 }}>
                  <TouchableOpacity
                    style={[styles.secondaryButton, listeningTarget === 'description' && isListening && { backgroundColor: '#FEE2E2' }]}
                    onPress={() => { if (isListening && listeningTarget === 'description') { stopVoice(); } else { startVoice('description'); } }}
                  >
                    <Ionicons name={(isListening && listeningTarget === 'description') ? 'mic-off' : 'mic'} size={16} color="#1A3A5F" />
                    <Text style={styles.secondaryButtonText}>{(isListening && listeningTarget === 'description') ? 'Stop' : 'Voice'}</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
           
            <View style={styles.navigationButtons}>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setCurrentStep(2)}
              >
                <Ionicons name="arrow-back" size={16} color="#1A3A5F" />
                <Text style={styles.secondaryButtonText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => setCurrentStep(4)}
              >
                <Text style={styles.buttonText}>Next</Text>
                <Ionicons name="arrow-forward" size={16} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {currentStep === 4 && (
          <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
              <Text style={styles.stepTitle}>Report Location</Text>
              <Text style={styles.stepSubtitle}>Capture a photo and pinpoint the exact location</Text>
            </View>
           
            <View style={styles.formGroup}>
              <Text style={styles.label}>Location Address</Text>
              <TextInput
                style={styles.input}
                placeholder="Location will be auto-filled from GPS"
                value={formData.location}
                onChangeText={(text) => setFormData(prev => ({...prev, location: text}))}
              />
              <View style={{ flexDirection: 'row', marginTop: 8 }}>
                <TextInput
                  style={[styles.input, { flex: 1, marginRight: 8 }]}
                  placeholder="Latitude"
                  keyboardType="numeric"
                  value={latInput}
                  onChangeText={setLatInput}
                />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Longitude"
                  keyboardType="numeric"
                  value={lonInput}
                  onChangeText={setLonInput}
                />
              </View>
              <View style={{ flexDirection: 'row', marginTop: 8 }}>
                <TouchableOpacity style={styles.secondaryButton} onPress={() => getCurrentLocation()}>
                  <Ionicons name="locate" size={16} color="#1A3A5F" />
                  <Text style={styles.secondaryButtonText}>Use My Location</Text>
                </TouchableOpacity>
                <View style={{ width: 8 }} />
              </View>
            </View>
           
            <View style={styles.cameraContainer}>
              <Ionicons name="camera" size={32} color="#138E0B" />
              <Text style={styles.cameraTitle}>Live Photo Capture</Text>
              <Text style={styles.cameraSubtitle}>Take a photo to automatically capture location</Text>
             
              {capturedImage ? (
                <Image source={{ uri: capturedImage }} style={styles.capturedImage} />
              ) : (
                <View style={styles.cameraPlaceholder}>
                  <Text style={styles.cameraPlaceholderText}>No photo captured yet</Text>
                </View>
              )}
             
              <View style={styles.cameraControls}>
                {!capturedImage ? (
                  <>
                    <TouchableOpacity
                      style={styles.primaryButton}
                      onPress={async () => {
                        if (typeof Camera === 'function') {
                          setCameraVisible(true);
                        } else {
                          await takePicture();
                        }
                      }}
                    >
                      <Ionicons name="camera" size={16} color="#fff" />
                      <Text style={styles.buttonText}>Take Photo</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={() => {
                      setCapturedImage(null);
                      setFormData(prev => ({ ...prev, image: null }));
                    }}
                  >
                    <Ionicons name="refresh" size={16} color="#1A3A5F" />
                    <Text style={styles.secondaryButtonText}>Retake Photo</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
           
            <View style={styles.formGroup}>
              <Text style={styles.label}>Pinpoint Location on Map</Text>
              <View style={styles.mapContainer}>
                {locationPermission ? (
                  <MapView
                    style={styles.map}
                    provider={PROVIDER_GOOGLE}
                    initialRegion={mapRegion}
                    onRegionChangeComplete={setMapRegion}
                    ref={mapRef}
                    onPress={(e) => {
                      const { latitude, longitude } = e.nativeEvent.coordinate || {};
                      if (latitude != null && longitude != null) {
                        setFormData(prev => ({ ...prev, latitude: normalizeCoord(latitude), longitude: normalizeCoord(longitude) }));
                        try { if (mapRef.current && typeof mapRef.current.animateToRegion === 'function') mapRef.current.animateToRegion(buildSafeRegion(latitude, longitude, 0.01, 0.01), 300); } catch (_) {}
                      }
                    }}
                  >
                    {isValidCoord(formData.latitude, formData.longitude) && (
                      <Marker
                        coordinate={{
                          latitude: normalizeCoord(formData.latitude),
                          longitude: normalizeCoord(formData.longitude)
                        }}
                        draggable
                        onDragEnd={(e) => {
                          const { latitude, longitude } = e.nativeEvent.coordinate || {};
                          setFormData(prev => ({ ...prev, latitude: normalizeCoord(latitude), longitude: normalizeCoord(longitude) }));
                        }}
                        title="Issue Location"
                        description={formData.location}
                      />
                    )}
                  </MapView>
                ) : (
                  <View style={[styles.map, { justifyContent: 'center', alignItems: 'center' }]}>
                    <Text style={{ color: '#6B7280', marginBottom: 8 }}>Location services not available</Text>
                    <TouchableOpacity style={styles.primaryButton} onPress={() => { try { Linking.openSettings(); } catch (_) {} }}>
                      <Text style={styles.buttonText}>Open Settings</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
           
            <View style={styles.navigationButtons}>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setCurrentStep(3)}
              >
                <Ionicons name="arrow-back" size={16} color="#1A3A5F" />
                <Text style={styles.secondaryButtonText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => setCurrentStep(5)}
              >
                <Text style={styles.buttonText}>Next</Text>
                <Ionicons name="arrow-forward" size={16} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {currentStep === 5 && (
          <View style={styles.stepContainer}>
            <View style={styles.stepHeader}>
              <Text style={styles.stepTitle}>Review Your Report</Text>
              <Text style={styles.stepSubtitle}>Please verify all information before submitting</Text>
            </View>
           
            <View style={[styles.card, styles.reviewCard]}>
              <Text style={styles.reviewTitle}>Report Summary</Text>
             
              <View style={styles.reviewGrid}>
                <Text style={styles.reviewLabel}>Category:</Text>
                <Text style={styles.reviewValue}>{selectedCategory || 'None selected'}</Text>
               
                <Text style={styles.reviewLabel}>Title:</Text>
                <Text style={styles.reviewValue}>{formData.title || 'Not provided'}</Text>
               
                <Text style={styles.reviewLabel}>Description:</Text>
                <Text style={styles.reviewValue}>{formData.description || 'Not provided'}</Text>
               
                <Text style={styles.reviewLabel}>Location:</Text>
                <Text style={styles.reviewValue}>{formData.location || 'Not provided'}</Text>
              </View>
             
              {capturedImage && (
                <>
                  <Text style={styles.reviewLabel}>Captured Image:</Text>
                  <Image source={{ uri: capturedImage }} style={styles.reviewImage} />
                </>
              )}
            </View>
           
            <View style={[styles.card, styles.infoCard]}>
              <View style={styles.infoContainer}>
                <Ionicons name="information-circle" size={24} color="#0369A1" />
                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>Important Information</Text>
                  <Text style={styles.infoText}>
                    • Your report will be forwarded to the relevant government department{'\n'}
                    • You will receive a unique reference ID to track progress{'\n'}
                    • Updates will be provided as the issue is addressed{'\n'}
                    • All information provided will be kept confidential
                  </Text>
                </View>
              </View>
            </View>
           
            <View style={styles.navigationButtons}>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setCurrentStep(4)}
              >
                <Ionicons name="arrow-back" size={16} color="#1A3A5F" />
                <Text style={styles.secondaryButtonText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.successButton}
                onPress={async () => { await submitReport(); }}
              >
                <Ionicons name="send" size={16} color="#fff" />
                <Text style={styles.buttonText}>Submit Report</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );

  const renderMyReports = () => (
    <ScrollView style={styles.pageContainer} contentContainerStyle={{ paddingBottom: 140 }}>
      <View style={styles.pageHeader}>
        <View>
          <Text style={styles.pageTitle}>My Reports</Text>
          <Text style={styles.pageSubtitle}>Track the status of all your submitted issues</Text>
        </View>
        <View style={styles.reportCountBadge}>
          <Text style={styles.reportCountText}>{reports.length} Reports Submitted</Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <LinearGradient
            colors={['#EF4444', '#DC2626']}
            style={styles.statIcon}
          >
            <Ionicons name="warning" size={24} color="#fff" />
          </LinearGradient>
          <View style={styles.statInfo}>
            <Text style={styles.statNumber}>
              {reports.filter(r => r.status === 'Submitted').length}
            </Text>
            <Text style={styles.statLabel}>Submitted</Text>
          </View>
        </View>

        <View style={styles.statCard}>
          <LinearGradient
            colors={['#F59E0B', '#D97706']}
            style={styles.statIcon}
          >
            <Ionicons name="time" size={24} color="#fff" />
          </LinearGradient>
          <View style={styles.statInfo}>
            <Text style={styles.statNumber}>
              {reports.filter(r => r.status === 'In Progress').length}
            </Text>
            <Text style={styles.statLabel}>In Progress</Text>
          </View>
        </View>

        <View style={styles.statCard}>
          <LinearGradient
            colors={['#10B981', '#059669']}
            style={styles.statIcon}
          >
            <Ionicons name="checkmark-circle" size={24} color="#fff" />
          </LinearGradient>
          <View style={styles.statInfo}>
            <Text style={styles.statNumber}>
              {reports.filter(r => r.status === 'Resolved').length}
            </Text>
            <Text style={styles.statLabel}>Resolved</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your Reports</Text>
        {reports.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="document-text" size={64} color="#E5E7EB" />
            <Text style={styles.emptyStateTitle}>No Reports Yet</Text>
            <Text style={styles.emptyStateText}>You haven't submitted any reports yet.</Text>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => setCurrentPage('reportIssue')}
            >
              <Ionicons name="add-circle" size={16} color="#fff" />
              <Text style={styles.buttonText}>Report Your First Issue</Text>
            </TouchableOpacity>
          </View>
        ) : (
          reports.map((report, index) => (
            <TouchableOpacity
              key={index}
              style={styles.myReportItem}
              onPress={() => {
                setSelectedReport(normalizeReport(report));
                setShowReportDetail(true);
              }}
            >
              <View style={styles.myReportHeader}>
                <Text style={styles.myReportTitle}>{report.title}</Text>
                <View style={[styles.statusBadge,
                  report.status === 'Submitted' ? styles.statusSubmitted :
                  report.status === 'In Progress' ? styles.statusProgress :
                  styles.statusResolved
                ]}>
                  <Text style={styles.statusText}>{report.status}</Text>
                </View>
              </View>
              <Text style={styles.myReportDesc}>{report.description}</Text>
              
              {/* Show completion details in the list view */}
              {report.status === 'Resolved' && report.completionPhoto && (
                <View style={styles.listCompletionPreview}>
                  <View style={styles.listCompletionPreviewHeader}>
                    <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                    <Text style={styles.listCompletionPreviewText}>Work Completed</Text>
                  </View>
                  {report.completionPhoto && (
                    <Image 
                      source={{ uri: report.completionPhoto }} 
                      style={styles.listCompletionPreviewImage}
                      resizeMode="cover"
                    />
                  )}
                  {report.workDescription && (
                    <Text style={styles.listCompletionPreviewDesc} numberOfLines={2}>
                      {report.workDescription}
                    </Text>
                  )}
                </View>
              )}
              
              <View style={styles.myReportDetails}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Category:</Text>
                  <Text style={styles.detailValue}>{report.category}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Location:</Text>
                  <Text style={styles.detailValue}>{report.location}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Reported:</Text>
                  <Text style={styles.detailValue}>{report.time}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Reference ID:</Text>
                  <Text style={[styles.detailValue, styles.refId]}>{report.id}</Text>
                </View>
                {report.department && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Department:</Text>
                    <Text style={styles.detailValue}>{report.department}</Text>
                  </View>
                )}
                {report.status === 'Resolved' && report.completedBy && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Completed By:</Text>
                    <Text style={[styles.detailValue, { color: '#10B981' }]}>{report.completedBy}</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>
    </ScrollView>
  );

  const renderMapView = () => (
    <ScrollView style={styles.pageContainer} contentContainerStyle={{ paddingBottom: 140 }}>
      <View style={styles.pageHeader}>
        <View>
          <Text style={styles.pageTitle}>Interactive Map View</Text>
          <Text style={styles.pageSubtitle}>View all reported issues on an interactive map</Text>
        </View>
        <View style={styles.mapActions}>
          <TouchableOpacity style={styles.mapActionButton} onPress={centerOnMyLocation}>
            <Ionicons name="locate" size={16} color="#1A3A5F" />
            <Text style={styles.mapActionText}>My Location</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.mapActionButton}>
            <Ionicons name="expand" size={16} color="#1A3A5F" />
            <Text style={styles.mapActionText}>Fullscreen</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.mapFilters}>
          <View style={styles.filterGroup}>
            <Text style={styles.filterLabel}>Filter by Category</Text>
            <View style={styles.filterSelect}>
              <Text style={styles.filterSelectText}>All Categories</Text>
              <Ionicons name="chevron-down" size={16} color="#6B7280" />
            </View>
          </View>
          <View style={styles.filterGroup}>
            <Text style={styles.filterLabel}>Filter by Status</Text>
            <View style={styles.filterSelect}>
              <Text style={styles.filterSelectText}>All Status</Text>
              <Ionicons name="chevron-down" size={16} color="#6B7280" />
            </View>
          </View>
        </View>
       
        <View style={styles.mapContainerLarge}>
          {locationPermission ? (
            <MapView
              style={styles.map}
              provider={PROVIDER_GOOGLE}
              region={isValidCoord(mapRegion.latitude, mapRegion.longitude) ? mapRegion : undefined}
              ref={mapRef}
            >
              {reports.map((report, index) => (
                isValidCoord(report.latitude, report.longitude) ? (
                  <Marker
                    key={index}
                    coordinate={{
                      latitude: normalizeCoord(report.latitude),
                      longitude: normalizeCoord(report.longitude)
                    }}
                    title={report.title}
                    description={report.location}
                    onPress={() => {
                      setSelectedReport(normalizeReport(report));
                      setShowReportDetail(true);
                    }}
                  >
                    <View style={[
                      styles.mapMarker,
                      report.status === 'Submitted' ? styles.markerSubmitted :
                      report.status === 'In Progress' ? styles.markerProgress :
                      styles.markerResolved
                    ]}>
                      {(() => {
                        const info = getCategoryIconInfo(report.category);
                        return <Icon family={info.family} name={info.name} size={16} color="#fff" />;
                      })()}
                    </View>
                  </Marker>
                ) : null
              ))}
            </MapView>
          ) : (
            <View style={[styles.map, { justifyContent: 'center', alignItems: 'center' }]}>
              <Text style={{ color: '#6B7280', marginBottom: 8 }}>Location services not available</Text>
              <TouchableOpacity style={styles.primaryButton} onPress={() => { try { Linking.openSettings(); } catch (_) {} }}>
                <Text style={styles.buttonText}>Open Settings</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.mapLegend}>
          <Text style={styles.legendTitle}>Map Legend</Text>
          <View style={styles.legendItems}>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, styles.legendSubmitted]} />
              <Text style={styles.legendText}>Submitted</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, styles.legendProgress]} />
              <Text style={styles.legendText}>In Progress</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, styles.legendResolved]} />
              <Text style={styles.legendText}>Resolved</Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  // Effect to fit map to coordinates when opening map view
  useEffect(() => {
    if (currentPage !== 'mapView') return;
    try {
      const coords = reports.filter(r => isValidCoord(r.latitude, r.longitude)).map(r => ({ latitude: normalizeCoord(r.latitude), longitude: normalizeCoord(r.longitude) }));
      if (!coords || coords.length === 0) return;
      if (mapRef.current && typeof mapRef.current.fitToCoordinates === 'function') {
        mapRef.current.fitToCoordinates(coords, { edgePadding: { top: 80, right: 80, bottom: 160, left: 80 }, animated: true });
      } else if (coords.length === 1 && mapRef.current && typeof mapRef.current.animateToRegion === 'function') {
        const c = coords[0];
        mapRef.current.animateToRegion({ latitude: c.latitude, longitude: c.longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 }, 400);
      }
    } catch (err) {}
  }, [currentPage, reports]);

  useEffect(() => {
    if (currentPage === 'mapView') {
      try {
        setMapRegion({
          latitude: 23.6345,
          longitude: 85.3803,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        });
      } catch (_) {}
      try { setSelectedReport(null); } catch (_) {}
      try { setShowReportDetail(false); } catch (_) {}
    }
  }, [currentPage]);

  return (
    <View style={[styles.container, darkMode && styles.darkContainer]}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />
      
      {/* Top-right user/logout control */}
      {typeof onLogout === 'function' && (
        <View style={styles.topRightContainer} pointerEvents="box-none">
          <TouchableOpacity style={styles.userButton} onPress={onLogout}>
            <Ionicons name="log-out" size={20} color="#1F2937" />
            <Text style={styles.userButtonText}>{userName}</Text>
          </TouchableOpacity>
        </View>
      )}
     
      {/* Main Content */}
      <View style={styles.mainContent}>
        {currentPage === 'dashboard' && renderDashboard()}
        {currentPage === 'reportIssue' && renderReportIssue()}
        {currentPage === 'myReports' && renderMyReports()}
        {currentPage === 'mapView' && renderMapView()}
      </View>

      {/* Bottom Navigation */}
      <View style={[styles.bottomNav, darkMode && styles.darkBottomNav]}>
        <TouchableOpacity
          style={[styles.navItem, currentPage === 'dashboard' && styles.navItemActive]}
          onPress={() => setCurrentPage('dashboard')}
        >
          <Ionicons
            name="home"
            size={24}
            color={currentPage === 'dashboard' ? '#138E0B' : '#6B7280'}
          />
          <Text style={[
            styles.navText,
            currentPage === 'dashboard' && styles.navTextActive
          ]}>Dashboard</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navItem, currentPage === 'reportIssue' && styles.navItemActive]}
          onPress={() => { try { resetForm(); } catch (_) {}; setCurrentPage('reportIssue'); }}
        >
          <Ionicons
            name="add-circle"
            size={24}
            color={currentPage === 'reportIssue' ? '#138E0B' : '#6B7280'}
          />
          <Text style={[
            styles.navText,
            currentPage === 'reportIssue' && styles.navTextActive
          ]}>Report</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navItem, currentPage === 'myReports' && styles.navItemActive]}
          onPress={() => setCurrentPage('myReports')}
        >
          <Ionicons
            name="document-text"
            size={24}
            color={currentPage === 'myReports' ? '#138E0B' : '#6B7280'}
          />
          <Text style={[
            styles.navText,
            currentPage === 'myReports' && styles.navTextActive
          ]}>My Reports</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navItem, currentPage === 'mapView' && styles.navItemActive]}
          onPress={() => setCurrentPage('mapView')}
        >
          <Ionicons
            name="map"
            size={24}
            color={currentPage === 'mapView' ? '#138E0B' : '#6B7280'}
          />
          <Text style={[
            styles.navText,
            currentPage === 'mapView' && styles.navTextActive
          ]}>Map View</Text>
        </TouchableOpacity>
      </View>

      {/* Camera Modal */}
      <Modal
        visible={cameraVisible}
        animationType="slide"
        onRequestClose={() => setCameraVisible(false)}
      >
        <View style={styles.cameraModal}>
          {typeof Camera === 'function' ? (
            <Camera
              style={styles.camera}
              type={cameraType}
              ref={cameraRef}
            >
              <View style={styles.cameraHeader}>
                <TouchableOpacity
                  style={styles.cameraButton}
                  onPress={() => setCameraVisible(false)}
                >
                  <Ionicons name="close" size={24} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cameraButton}
                  onPress={() => setCameraType(prev => {
                    const back = getCameraTypeConst('back');
                    const front = getCameraTypeConst('front');
                    return prev === back ? front : back;
                  })}
                >
                  <Ionicons name="camera-reverse" size={24} color="#fff" />
                </TouchableOpacity>
              </View>
              <View style={styles.cameraFooter}>
                <TouchableOpacity
                  style={styles.captureButton}
                  onPress={takePicture}
                >
                  <Ionicons name="radio-button-on" size={64} color="#fff" />
                </TouchableOpacity>
              </View>
            </Camera>
          ) : (
            <View style={[styles.camera, styles.cameraPlaceholder]}>
              <Text style={{ color: '#fff', textAlign: 'center', marginTop: 40 }}>Camera not available in this environment.</Text>
              <TouchableOpacity
                style={[styles.primaryButton, { alignSelf: 'center', marginTop: 20 }]}
                onPress={async () => {
                  try {
                    const cameraOptions = { quality: 0.8, exif: true };
                    if (MEDIA_TYPE_IMAGES) cameraOptions.mediaTypes = MEDIA_TYPE_IMAGES;
                    pushDebug('fallback launchCameraAsync start');
                    const result = await ImagePicker.launchCameraAsync(cameraOptions);
                    pushDebug('fallback launchCameraAsync returned');
                    const uri = extractUriFromResult(result);
                    if (uri) {
                      pushDebug('fallback camera: got uri');
                      const exifCoords = (result && result.exif) ? extractCoordsFromExif(result.exif) : null;
                      if (exifCoords) {
                        const nLat = normalizeCoord(exifCoords.latitude);
                        const nLng = normalizeCoord(exifCoords.longitude);
                        setCapturedImage(uri);
                        setFormData(prev => ({ ...prev, image: uri, latitude: nLat, longitude: nLng }));
                        setLatInput(nLat != null ? String(nLat) : '');
                        setLonInput(nLng != null ? String(nLng) : '');
                        try { await getAddressFromCoordinates(nLat, nLng); } catch (_) {}
                      } else {
                        setCapturedImage(uri);
                        setFormData(prev => ({ ...prev, image: uri }));
                        try { await getCurrentLocation(); } catch (e) { pushDebug('getCurrentLocation after fallback failed: ' + (e?.message || e)); }
                      }
                      setCameraVisible(false);
                      pushDebug('fallback camera: state updated');
                    }
                  } catch (e) {
                    Alert.alert('Error', 'Failed to open camera: ' + (e?.message || e));
                  }
                }}
              >
                <Ionicons name="camera" size={16} color="#fff" />
                <Text style={styles.buttonText}>Open Camera</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.secondaryButton, { alignSelf: 'center', marginTop: 12 }]}
                onPress={() => setCameraVisible(false)}
              >
                <Ionicons name="close" size={16} color="#1A3A5F" />
                <Text style={styles.secondaryButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>

      {/* Success Modal */}
      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSuccessModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.successModal}>
            <View style={styles.successIcon}>
              <Ionicons name="checkmark-circle" size={64} color="#10B981" />
            </View>
            <Text style={styles.successTitle}>Report Submitted Successfully!</Text>
            <Text style={styles.successMessage}>
              Your civic issue has been reported to the relevant department.
              You can track the progress in the "My Reports" section.
            </Text>
            {reports.length > 0 && (
              <Text style={styles.referenceId}>
                Reference ID: {reports[0].id}
              </Text>
            )}
            <View style={styles.successActions}>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => {
                  setShowSuccessModal(false);
                  resetForm();
                  setCurrentPage('dashboard');
                }}
              >
                <Text style={styles.secondaryButtonText}>Back to Dashboard</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => {
                  setShowSuccessModal(false);
                  resetForm();
                  setCurrentPage('myReports');
                }}
              >
                <Text style={styles.buttonText}>View My Reports</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Report Detail Modal - Updated with completion details */}
      <Modal
        visible={showReportDetail}
        transparent
        animationType="slide"
        onRequestClose={() => setShowReportDetail(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.detailModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Report Details</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowReportDetail(false)}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
           
            {selectedReport && (
              <ScrollView style={styles.modalContent}>
                <View style={styles.detailSection}>
                  <Text style={styles.detailTitle}>{selectedReport.title}</Text>
                  <View style={[styles.statusBadge,
                    selectedReport.status === 'Submitted' ? styles.statusSubmitted :
                    selectedReport.status === 'In Progress' ? styles.statusProgress :
                    styles.statusResolved
                  ]}>
                    <Text style={styles.statusText}>{selectedReport.status}</Text>
                  </View>
                </View>

                {/* Show completion details prominently if resolved */}
                {selectedReport.status === 'Resolved' && selectedReport.completionPhoto && (
                  <View style={styles.completionSection}>
                    <LinearGradient
                      colors={['#10B981', '#059669']}
                      style={styles.completionHeader}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                    >
                      <Ionicons name="checkmark-circle" size={20} color="#fff" />
                      <Text style={styles.completionHeaderText}>Work Completed ✓</Text>
                    </LinearGradient>

                    {selectedReport.completionPhoto && (
                      <View style={styles.completionPhotoContainer}>
                        <Image 
                          source={{ uri: selectedReport.completionPhoto }} 
                          style={styles.completionPhoto}
                          resizeMode="cover"
                        />
                        <View style={styles.completionPhotoBadge}>
                          <Ionicons name="camera" size={12} color="#fff" />
                          <Text style={styles.completionPhotoBadgeText}>Completion Photo</Text>
                        </View>
                      </View>
                    )}

                    {selectedReport.workDescription && (
                      <View style={styles.completionDescription}>
                        <Text style={styles.completionLabel}>Work Description:</Text>
                        <Text style={styles.completionText}>{selectedReport.workDescription}</Text>
                      </View>
                    )}

                    <View style={styles.completionMeta}>
                      <View style={styles.completionMetaItem}>
                        <Ionicons name="person" size={14} color="#6B7280" />
                        <Text style={styles.completionMetaText}>
                          Completed by: {selectedReport.completedBy || 'Department'}
                        </Text>
                      </View>
                      {selectedReport.completionDate && (
                        <View style={styles.completionMetaItem}>
                          <Ionicons name="calendar" size={14} color="#6B7280" />
                          <Text style={styles.completionMetaText}>
                            {new Date(selectedReport.completionDate).toLocaleDateString()}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                )}

                {selectedReport.image && !selectedReport.completionPhoto && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailLabel}>Reported Image</Text>
                    <Image source={{ uri: selectedReport.image }} style={styles.reviewImage} />
                  </View>
                )}

                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Description</Text>
                  <Text style={styles.detailText}>{selectedReport.description}</Text>
                </View>
               
                <View style={styles.detailGrid}>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Category</Text>
                    <Text style={styles.detailValue}>{selectedReport.category}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Location</Text>
                    <Text style={styles.detailValue}>{selectedReport.location}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Reported</Text>
                    <Text style={styles.detailValue}>{selectedReport.time}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Reference ID</Text>
                    <Text style={styles.detailValue}>{selectedReport.id}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Department</Text>
                    <Text style={styles.detailValue}>{selectedReport.department}</Text>
                  </View>
                  {selectedReport.status === 'Resolved' && selectedReport.completedBy && (
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>Completed By</Text>
                      <Text style={[styles.detailValue, { color: '#10B981' }]}>{selectedReport.completedBy}</Text>
                    </View>
                  )}
                </View>
               
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Location on Map</Text>
                  <View style={styles.mapContainerSmall}>
                    {isValidCoord(selectedReport.latitude, selectedReport.longitude) ? (
                      <MapView
                        style={styles.map}
                        provider={PROVIDER_GOOGLE}
                        ref={detailMapRef}
                        region={isValidCoord(selectedReport.latitude, selectedReport.longitude) ? buildSafeRegion(selectedReport.latitude, selectedReport.longitude, 0.01, 0.01) : undefined}
                        scrollEnabled={false}
                      >
                        <Marker
                          coordinate={{
                            latitude: normalizeCoord(selectedReport.latitude),
                            longitude: normalizeCoord(selectedReport.longitude)
                          }}
                          title={selectedReport.title}
                          description={selectedReport.location}
                        />
                      </MapView>
                    ) : (
                      <View style={[styles.map, { justifyContent: 'center', alignItems: 'center' }]}>
                        <Text style={{ color: '#6B7280' }}>Location not available</Text>
                      </View>
                    )}
                  </View>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── Styles ───────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 24,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.15,
        shadowRadius: 25,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  darkContainer: {
    backgroundColor: 'rgba(15,23,42,0.95)',
  },
  mainContent: {
    flex: 1,
    backgroundColor: '#FAFBFC',
  },
  pageContainer: {
    flex: 1,
    padding: 16,
    paddingBottom: 96,
  },
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  pageSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    maxWidth: 200,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
      },
      android: {
        elevation: 4,
      },
    }),
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  statInfo: {
    flex: 1,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  reportItem: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  reportIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  reportContent: {
    flex: 1,
  },
  reportTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  reportDesc: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  reportMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
    marginBottom: 4,
  },
  metaText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  statusSubmitted: {
    backgroundColor: '#FEF3C7',
  },
  statusProgress: {
    backgroundColor: '#DBEAFE',
  },
  statusResolved: {
    backgroundColor: '#D1FAE5',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  primaryButton: {
    backgroundColor: '#138E0B',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  primaryIconButton: {
    backgroundColor: '#138E0B',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButton: {
    backgroundColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  successButton: {
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  logoutButton: {
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
  },
  secondaryButtonText: {
    color: '#1A3A5F',
    fontWeight: '600',
    marginLeft: 8,
  },
  iconButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  notificationBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  notificationsPanel: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  notificationsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  notificationsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  notificationUnread: {
    backgroundColor: '#F0FDF4',
  },
  notificationText: {
    color: '#1F2937',
    fontSize: 14,
    marginBottom: 2,
  },
  notificationTime: {
    color: '#6B7280',
    fontSize: 12,
  },
  emptyText: {
    color: '#6B7280',
    fontSize: 14,
    paddingVertical: 12,
    textAlign: 'center',
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingVertical: 8,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 70,
    paddingBottom: Platform.OS === 'android' ? 12 : 20,
  },
  darkBottomNav: {
    backgroundColor: '#1F2937',
    borderTopColor: '#374151',
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  navItemActive: {},
  navText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  navTextActive: {
    color: '#138E0B',
    fontWeight: '600',
  },
  topRightContainer: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 36 : 56,
    right: 16,
    zIndex: 50,
  },
  userButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  userButtonText: {
    marginLeft: 8,
    color: '#1F2937',
    fontWeight: '600',
  },
  stepIndicator: {
    marginBottom: 24,
  },
  stepProgressBar: {
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    marginBottom: 24,
    position: 'relative',
  },
  stepProgress: {
    height: 4,
    backgroundColor: '#138E0B',
    borderRadius: 2,
    position: 'absolute',
    top: 0,
    left: 0,
  },
  step: {
    alignItems: 'center',
    position: 'absolute',
    top: -12,
    width: 60,
    marginLeft: -30,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  stepActive: {
    backgroundColor: '#138E0B',
  },
  stepCompleted: {
    backgroundColor: '#10B981',
  },
  stepNumberText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '600',
  },
  stepNumberActiveText: {
    color: '#fff',
  },
  stepLabel: {
    fontSize: 10,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  stepLabelActive: {
    color: '#138E0B',
    fontWeight: '600',
  },
  stepContainer: {},
  stepHeader: {
    marginBottom: 20,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  categoryItem: {
    width: '48%',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  categorySelected: {
    borderColor: '#138E0B',
    backgroundColor: '#F0F9FF',
  },
  categoryText: {
    fontSize: 14,
    color: '#1F2937',
    marginTop: 8,
    textAlign: 'center',
  },
  languageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  languageItem: {
    width: '48%',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  languageFlag: {
    fontSize: 24,
    marginBottom: 8,
  },
  languageName: {
    fontSize: 14,
    color: '#1F2937',
    textAlign: 'center',
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  navigationButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  cameraContainer: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  cameraTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 8,
  },
  cameraSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  cameraPlaceholder: {
    width: '100%',
    height: 200,
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  cameraPlaceholderText: {
    fontSize: 14,
    color: '#6B7280',
  },
  capturedImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 16,
  },
  cameraControls: {
    flexDirection: 'row',
  },
  mapContainer: {
    height: 200,
    borderRadius: 8,
    overflow: 'hidden',
  },
  mapContainerLarge: {
    height: 300,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 16,
  },
  mapContainerSmall: {
    height: 150,
    borderRadius: 8,
    overflow: 'hidden',
  },
  map: {
    width: '100%',
    height: '100%',
  },
  reviewCard: {
    marginBottom: 16,
  },
  reportThumb: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginLeft: 12,
    marginRight: 8,
  },
  reviewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  reviewLabel: {
    width: '30%',
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  reviewValue: {
    width: '70%',
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  reviewImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginTop: 8,
  },
  infoCard: {
    marginBottom: 24,
  },
  infoContainer: {
    flexDirection: 'row',
  },
  infoContent: {
    flex: 1,
    marginLeft: 12,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0369A1',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  reportCountBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  reportCountText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E40AF',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 24,
    textAlign: 'center',
  },
  myReportItem: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  myReportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  myReportTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
    marginRight: 12,
  },
  myReportDesc: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  myReportDetails: {},
  detailRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  detailLabel: {
    width: 100,
    fontSize: 14,
    color: '#6B7280',
  },
  detailValue: {
    flex: 1,
    fontSize: 14,
    color: '#1F2937',
  },
  refId: {
    fontWeight: '600',
    color: '#138E0B',
  },
  mapActions: {
    flexDirection: 'row',
  },
  mapActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 8,
  },
  mapActionText: {
    fontSize: 14,
    color: '#1A3A5F',
    marginLeft: 4,
  },
  mapFilters: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  filterGroup: {
    flex: 1,
    marginRight: 12,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  filterSelect: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
  },
  filterSelectText: {
    fontSize: 14,
    color: '#1F2937',
  },
  mapLegend: {
    marginTop: 16,
  },
  legendTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  legendItems: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    marginBottom: 8,
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 8,
  },
  legendSubmitted: {
    backgroundColor: '#FEF3C7',
  },
  legendProgress: {
    backgroundColor: '#DBEAFE',
  },
  legendResolved: {
    backgroundColor: '#D1FAE5',
  },
  legendText: {
    fontSize: 14,
    color: '#6B7280',
  },
  mapMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  markerSubmitted: {
    backgroundColor: '#F59E0B',
  },
  markerProgress: {
    backgroundColor: '#3B82F6',
  },
  markerResolved: {
    backgroundColor: '#10B981',
  },
  cameraModal: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  cameraHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
  },
  cameraButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraFooter: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  captureButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  successModal: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    width: '100%',
  },
  successIcon: {
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
    textAlign: 'center',
  },
  successMessage: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 24,
  },
  referenceId: {
    fontSize: 16,
    fontWeight: '600',
    color: '#138E0B',
    marginBottom: 24,
  },
  successActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  detailModal: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '100%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    padding: 16,
  },
  detailSection: {
    marginBottom: 16,
  },
  detailTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  detailText: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  detailItem: {
    width: '50%',
    marginBottom: 12,
  },
  detailValue: {
    fontSize: 14,
    color: '#6B7280',
  },
  // Completion styles
  completionSection: {
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    marginVertical: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#D1FAE5',
  },
  completionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 8,
  },
  completionHeaderText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  completionPhotoContainer: {
    position: 'relative',
    margin: 12,
    borderRadius: 8,
    overflow: 'hidden',
  },
  completionPhoto: {
    width: '100%',
    height: 200,
    borderRadius: 8,
  },
  completionPhotoBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 4,
  },
  completionPhotoBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  completionDescription: {
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  completionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#065F46',
    marginBottom: 4,
  },
  completionText: {
    fontSize: 14,
    color: '#1F2937',
    lineHeight: 20,
  },
  completionMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#D1FAE5',
    gap: 12,
  },
  completionMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  completionMetaText: {
    fontSize: 12,
    color: '#6B7280',
  },
  completionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  completionBadgeText: {
    fontSize: 11,
    color: '#10B981',
    fontWeight: '600',
  },
  listCompletionPreview: {
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
    padding: 10,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#D1FAE5',
  },
  listCompletionPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  listCompletionPreviewText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#065F46',
  },
  listCompletionPreviewImage: {
    width: '100%',
    height: 120,
    borderRadius: 6,
    marginBottom: 6,
  },
  listCompletionPreviewDesc: {
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 16,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
  },
  errorText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
    textAlign: 'center'
  },
  errorModule: {
    fontSize: 14,
    color: '#111827',
    marginBottom: 4,
  },
  errorHint: {
    marginTop: 12,
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center'
  },
});