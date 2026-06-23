import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';

// Try to load AsyncStorage
let AsyncStorage = null;
try {
  AsyncStorage = require('@react-native-async-storage/async-storage').default;
} catch (e) {
  console.warn('AsyncStorage not available:', e?.message);
}

const DEPARTMENTS = [
  'Public Works Department',
  'Water Supply Department',
  'Electricity Board',
  'Sanitation Department',
  'Traffic Management',
  'Parks & Recreation',
  'Municipal Office',
  'Super Admin',
];

const AdminLogin = () => {
  const router = useRouter();
  const { adminLogin } = useAuth();

  const [email, setEmail]           = useState('');
  const [password, setPassword]     = useState('');
  const [department, setDepartment] = useState('');
  const [showPassword, setShowPassword]         = useState(false);
  const [isLoading, setIsLoading]   = useState(false);
  const [showDeptPicker, setShowDeptPicker]     = useState(false);

  // Check already-logged-in via AuthContext
  useEffect(() => {
    (async () => {
      try {
        if (AsyncStorage) {
          const token = await AsyncStorage.getItem('adminToken');
          if (token) {
            router.replace('/admin');
          }
        }
      } catch (_) {}
    })();
  }, []);

  const isValidEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);

  const handleSubmit = async () => {
    if (!email.trim() || !password || !department) {
      Alert.alert('Error', 'Please fill in all fields!');
      return;
    }
    if (!isValidEmail(email.trim())) {
      Alert.alert('Error', 'Please enter a valid email address!');
      return;
    }

    setIsLoading(true);
    try {
      const result = await adminLogin(email.trim(), password);

      if (result.success) {
        const admin = result.admin;
        // Validate that the selected department matches the admin's actual department
        if (
          department !== admin.department &&
          admin.role !== 'superadmin' &&
          department !== 'Super Admin'
        ) {
          Alert.alert(
            'Department Mismatch',
            `This account belongs to the "${admin.department}" department, not "${department}". Please select the correct department.`
          );
          setIsLoading(false);
          return;
        }

        Alert.alert('Success', 'Authentication successful! Redirecting...', [
          { text: 'OK', onPress: () => router.replace('/admin') },
        ]);
      } else {
        Alert.alert(
          'Login Failed',
          result.message || 'Invalid credentials. Please check your email and password.'
        );
      }
    } catch (e) {
      Alert.alert('Error', 'Login failed. Please check your network connection.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar backgroundColor="#138E0B" barStyle="light-content" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <LinearGradient
          colors={['#138E0B', '#0B4DE0']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Back Button */}
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={22} color="#fff" />
              <Text style={styles.backText}>Back to Home</Text>
            </TouchableOpacity>

            {/* Branding */}
            <View style={styles.brandSection}>
              <Text style={styles.brandTitle}>
                Civic<Text style={styles.brandAccent}>Connect</Text>
              </Text>
              <Text style={styles.brandSubtitle}>Government of Jharkhand</Text>
              <View style={styles.badgeRow}>
                <View style={styles.adminBadge}>
                  <Ionicons name="shield-checkmark" size={14} color="#fff" />
                  <Text style={styles.adminBadgeText}>ADMIN PORTAL</Text>
                </View>
              </View>
            </View>

            {/* Card */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Administrator Login</Text>
              <Text style={styles.cardSubtitle}>
                Restricted access for authorized personnel only
              </Text>

              {/* Email */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Administrator Email</Text>
                <View style={styles.inputRow}>
                  <Ionicons name="mail" size={18} color="#6B7280" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter admin email"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
              </View>

              {/* Password */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.inputRow}>
                  <Ionicons name="lock-closed" size={18} color="#6B7280" style={styles.inputIcon} />
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="Enter admin password"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    placeholderTextColor="#9CA3AF"
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeBtn}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off' : 'eye'}
                      size={18}
                      color="#6B7280"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Department Picker */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Department</Text>
                <TouchableOpacity
                  style={styles.inputRow}
                  onPress={() => setShowDeptPicker(!showDeptPicker)}
                >
                  <Ionicons name="business" size={18} color="#6B7280" style={styles.inputIcon} />
                  <Text
                    style={[
                      styles.pickerText,
                      { color: department ? '#1A3A5F' : '#9CA3AF' },
                    ]}
                  >
                    {department || 'Select Department'}
                  </Text>
                  <Ionicons
                    name={showDeptPicker ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#6B7280"
                  />
                </TouchableOpacity>

                {showDeptPicker && (
                  <View style={styles.dropdown}>
                    {DEPARTMENTS.map((dept) => (
                      <TouchableOpacity
                        key={dept}
                        style={[
                          styles.dropdownItem,
                          department === dept && styles.dropdownItemActive,
                        ]}
                        onPress={() => {
                          setDepartment(dept);
                          setShowDeptPicker(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownText,
                            department === dept && styles.dropdownTextActive,
                          ]}
                        >
                          {dept === 'Super Admin' ? `👑 ${dept} (All Departments)` : dept}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Submit */}
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={isLoading}
                style={{ marginTop: 8 }}
              >
                <LinearGradient
                  colors={isLoading ? ['#9CA3AF', '#9CA3AF'] : ['#138E0B', '#0B4DE0']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.submitBtn}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <Ionicons name="log-in" size={20} color="#fff" />
                      <Text style={styles.submitText}>Login to Dashboard</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              {/* Credentials hint */}
              <View style={styles.securityNotice}>
                <Ionicons name="warning" size={14} color="#138E0B" />
                <Text style={styles.securityText}>
                  This system is restricted to authorized personnel only. Unauthorized access
                  attempts will be logged.
                </Text>
              </View>

              {/* Quick creds reference */}
              <TouchableOpacity
                style={styles.credHint}
                onPress={() =>
                  Alert.alert(
                    'Demo Credentials',
                    'Super Admin:\nEmail: superadmin@civicconnect.gov.in\nPassword: Super@1234\n\nPublic Works:\nEmail: pwd.admin@civicconnect.gov.in\nPassword: PWD@1234\n\nWater Supply:\nEmail: water.admin@civicconnect.gov.in\nPassword: WATER@1234'
                  )
                }
              >
                <Ionicons name="information-circle-outline" size={14} color="#0B4DE0" />
                <Text style={styles.credHintText}>View demo credentials</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </LinearGradient>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default AdminLogin;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#138E0B',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 40,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  backText: {
    color: '#fff',
    marginLeft: 6,
    fontSize: 15,
    fontWeight: '500',
  },
  brandSection: {
    alignItems: 'center',
    marginBottom: 28,
  },
  brandTitle: {
    fontSize: 36,
    fontWeight: '800',
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
    letterSpacing: 1,
  },
  brandAccent: {
    color: '#FF9800',
  },
  brandSubtitle: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: '500',
    marginTop: 4,
    letterSpacing: 0.5,
  },
  badgeRow: {
    marginTop: 14,
  },
  adminBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#138E0B',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  adminBadgeText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 1,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A3A5F',
    textAlign: 'center',
    marginBottom: 6,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1A3A5F',
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F9FF',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#1A3A5F',
    padding: 0,
  },
  eyeBtn: {
    paddingLeft: 8,
  },
  pickerText: {
    flex: 1,
    fontSize: 15,
  },
  dropdown: {
    marginTop: 6,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  dropdownItemActive: {
    backgroundColor: '#F0FFF4',
  },
  dropdownText: {
    fontSize: 14,
    color: '#374151',
  },
  dropdownTextActive: {
    color: '#138E0B',
    fontWeight: '600',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 10,
    shadowColor: '#138E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  submitText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(19,142,11,0.08)',
    borderLeftWidth: 4,
    borderLeftColor: '#138E0B',
    borderRadius: 8,
    padding: 12,
    marginTop: 20,
    gap: 8,
  },
  securityText: {
    flex: 1,
    fontSize: 12,
    color: '#138E0B',
    lineHeight: 18,
  },
  credHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    gap: 4,
  },
  credHintText: {
    fontSize: 13,
    color: '#0B4DE0',
    textDecorationLine: 'underline',
  },
});