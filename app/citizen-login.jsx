import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ImageBackground,
  Alert,
  Platform,
  KeyboardAvoidingView,
  Modal,
  Animated,
  Easing,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, FontAwesome, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Checkbox from 'expo-checkbox';
import * as Animatable from 'react-native-animatable';
import { useRouter } from 'expo-router';

const AuthScreen = () => {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [gender, setGender] = useState('male');
  const [rememberMe, setRememberMe] = useState(false);
  const [emailHintVisible, setEmailHintVisible] = useState(false);
  const [phoneStatus, setPhoneStatus] = useState({ message: '', type: '' });
  const [otpStatus, setOtpStatus] = useState({ message: '', type: '' });
  const [modalVisible, setModalVisible] = useState(false);
  const [shimmerAnim] = useState(new Animated.Value(0));
  const [loginSuccessVisible, setLoginSuccessVisible] = useState(false);

  // Start shimmer animation
  React.useEffect(() => {
    const animateShimmer = () => {
      shimmerAnim.setValue(0);
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 3000,
        easing: Easing.linear,
        useNativeDriver: true,
      }).start(() => animateShimmer());
    };
    animateShimmer();
  }, []);

  // Helpers: AsyncStorage
  const USERS_KEY = 'users';
  const REMEMBER_EMAIL_KEY = 'rememberedEmail';
  const CURRENT_USER_KEY = 'currentUser';

  const getUsers = async () => {
    try {
      const raw = await AsyncStorage.getItem(USERS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  };

  const saveUsers = async (list) => {
    try {
      await AsyncStorage.setItem(USERS_KEY, JSON.stringify(list));
    } catch {}
  };

  const loadRememberedEmail = async () => {
    try {
      const val = await AsyncStorage.getItem(REMEMBER_EMAIL_KEY);
      if (val) {
        setEmail(val);
        setRememberMe(true);
      }
    } catch {}
  };

  const rememberEmail = async (value) => {
    try {
      if (value) {
        await AsyncStorage.setItem(REMEMBER_EMAIL_KEY, value);
      } else {
        await AsyncStorage.removeItem(REMEMBER_EMAIL_KEY);
      }
    } catch {}
  };

  React.useEffect(() => {
    loadRememberedEmail();
  }, []);

  const toggleForm = () => {
    setIsLogin(!isLogin);
    // Reset form fields when toggling
    if (isLogin) {
      setPassword('');
      setConfirmPassword('');
      setName('');
      setPhone('');
      setOtp('');
      setGender('male');
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const phoneValid = (num) => {
    return /^[0-9]{10}$/.test(num || '');
  };

  const generateOtp = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  const sendOtp = () => {
    if (!phoneValid(phone)) {
      setPhoneStatus({ message: '❌ Invalid number', type: 'error' });
      return false;
    }

    const code = generateOtp();
    const expiry = Date.now() + 5 * 60 * 1000; // 5 minutes

    // In a real app, you would store this in secure storage
    // For demo purposes, we'll just log it
    console.log('Demo OTP for +91-' + phone + ':', code);

    setPhoneStatus({ message: '✅ OTP Sent', type: 'success' });
    setOtpStatus({
      message: 'OTP: ' + code + ' (Demo mode - check console)',
      type: 'success',
    });

    showNotification('Demo OTP: ' + code + ' (Check console)', 'success');
    return true;
  };

  const verifyOtp = () => {
    // In a real app, you would verify against the stored OTP
    // For demo purposes, we'll just show a success message
    setOtpStatus({ message: '✅ Mobile number verified successfully!', type: 'success' });
    setPhoneStatus({ message: '✅ Verified', type: 'success' });
    showNotification('Mobile number verified successfully!', 'success');
  };

  const handleLogin = async () => {
    const emailNorm = (email || '').trim().toLowerCase();
    const passwordNorm = (password || '').trim();

    if (!emailNorm || !passwordNorm) {
      showNotification('Please fill in all fields!', 'error');
      return;
    }

    if (!isValidEmail(emailNorm)) {
      showNotification('Please enter a valid email address!', 'error');
      return;
    }

    const users = await getUsers();
    const user = users.find(u => (u.email || '').toLowerCase() === emailNorm && (u.password || '') === passwordNorm);

    if (!user) {
      showNotification('Invalid email or password. Please try again.', 'error');
      return;
    }

    // Remember email preference
    await rememberEmail(rememberMe ? emailNorm : '');
    // Save current user
    try { await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user)); } catch {}

    // Show attractive success UI and navigate shortly after
    setLoginSuccessVisible(true);
    setTimeout(() => {
      try { router.replace('/userdashboard'); } catch {}
      setLoginSuccessVisible(false);
    }, 1000);
  };

  const handleSignup = async () => {
    const emailNorm = (email || '').trim().toLowerCase();
    const passwordNorm = (password || '').trim();
    const confirmNorm = (confirmPassword || '').trim();
    const nameNorm = (name || '').trim();

    if (!emailNorm || !passwordNorm || !confirmNorm || !nameNorm) {
      showNotification('Please fill in all fields!', 'error');
      return;
    }

    if (!isValidEmail(emailNorm)) {
      showNotification('Please enter a valid email address!', 'error');
      return;
    }

    if (passwordNorm !== confirmNorm) {
      showNotification('Passwords do not match!', 'error');
      return;
    }

    if (passwordNorm.length < 6) {
      showNotification('Password must be at least 6 characters long!', 'error');
      return;
    }

    // Compose user data and persist locally
    const userData = {
      id: 'user_' + Date.now(),
      name: nameNorm,
      email: emailNorm,
      password: passwordNorm,
      role: 'citizen',
      phone,
      gender,
      registeredAt: new Date().toISOString()
    };
    // Load, prevent duplicates, then save
    const list = await getUsers();
    const exists = list.some(u => (u.email || '').toLowerCase() === emailNorm);
    if (exists) {
      showNotification('An account with this email already exists.', 'error');
      return;
    }
    list.push(userData);
    await saveUsers(list);

    showNotification('Registration successful! Switching to login...', 'success');

    // Switch to login form after a delay
    setTimeout(() => {
      setIsLogin(true);
      setEmail(emailNorm);
      setPassword('');
      setName('');
      setPhone('');
      setOtp('');
      setConfirmPassword('');
      setGender('male');
      showNotification('Please login with your credentials', 'success');
    }, 1000);
  };

  const showNotification = (message, type) => {
    Alert.alert(
      type === 'success' ? 'Success' : 'Error',
      message,
      [{ text: 'OK' }]
    );
  };

  const handleSubmit = () => {
    if (isLogin) {
      handleLogin();
    } else {
      handleSignup();
    }
  };

  const shimmerTranslateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-300, 300],
  });

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <LinearGradient
        colors={['#138E0B', '#0B4DE0']}
        style={styles.gradientBackground}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <View style={styles.authContainer}>
            {/* Left Panel - Branding */}
            <LinearGradient
              colors={['#138E0B', '#0B4DE0']}
              style={styles.authBranding}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.shimmerBar}>
                <Animated.View
                  style={[
                    styles.shimmer,
                    { transform: [{ translateX: shimmerTranslateX }] },
                  ]}
                />
              </View>
              <View style={styles.brandLogo}>
                <Text style={styles.brandLogoText}>
                  Civic<Text style={styles.brandLogoAccent}>Connect</Text>
                </Text>
                <Text style={styles.brandSubtext}>Government of Jharkhand</Text>
              </View>

              <View style={styles.brandContent}>
                <Text style={styles.brandTitle}>Transform Jharkhand Together</Text>
                <Text style={styles.brandDescription}>
                  Join thousands of citizens who are making a difference by reporting and resolving civic issues in their communities.
                </Text>

                <View style={styles.brandFeatures}>
                  <Animatable.View 
                    animation="fadeInLeft" 
                    duration={1000}
                    style={styles.brandFeature}
                  >
                    <View style={styles.featureIcon}>
                      <Ionicons name="location" size={20} color="#fff" />
                    </View>
                    <Text style={styles.featureText}>Location-based issue reporting</Text>
                  </Animatable.View>
                  <Animatable.View 
                    animation="fadeInLeft" 
                    duration={1000}
                    delay={200}
                    style={styles.brandFeature}
                  >
                    <View style={styles.featureIcon}>
                      <Ionicons name="time" size={20} color="#fff" />
                    </View>
                    <Text style={styles.featureText}>Quick response and resolution</Text>
                  </Animatable.View>
                  <Animatable.View 
                    animation="fadeInLeft" 
                    duration={1000}
                    delay={400}
                    style={styles.brandFeature}
                  >
                    <View style={styles.featureIcon}>
                      <Ionicons name="shield-checkmark" size={20} color="#fff" />
                    </View>
                    <Text style={styles.featureText}>Secure and trusted platform</Text>
                  </Animatable.View>
                </View>
              </View>
            </LinearGradient>

            {/* Right Panel - Form */}
            <View style={styles.authFormContainer}>
              <View style={styles.shimmerBar}>
                <Animated.View
                  style={[
                    styles.shimmer,
                    { transform: [{ translateX: shimmerTranslateX }] },
                  ]}
                />
              </View>
              <View style={styles.authCard}>
                <Animatable.Text 
                  animation="fadeInDown" 
                  duration={600}
                  style={styles.formTitle}
                >
                  {isLogin ? 'Citizen Login' : 'Create Account'}
                </Animatable.Text>
                <Animatable.Text 
                  animation="fadeInDown" 
                  duration={600}
                  delay={100}
                  style={styles.formSubtitle}
                >
                  {isLogin ? 'Welcome back! Please login to your account' : 'Join us today! Create your citizen account'}
                </Animatable.Text>

                <View style={styles.form}>
                  {/* Name (signup only) */}
                  {!isLogin && (
                    <Animatable.View 
                      animation="fadeInUp" 
                      duration={600}
                      style={styles.formGroup}
                    >
                      <Text style={styles.label}>Full Name</Text>
                      <View style={styles.inputContainer}>
                        <Ionicons name="person" size={20} color="#6B7280" style={styles.inputIcon} />
                        <TextInput
                          style={styles.input}
                          placeholder="Your full name"
                          value={name}
                          onChangeText={setName}
                        />
                      </View>
                    </Animatable.View>
                  )}

                  {/* Email */}
                  <Animatable.View 
                    animation="fadeInUp" 
                    duration={600}
                    delay={200}
                    style={styles.formGroup}
                  >
                    <Text style={styles.label}>Email Address</Text>
                    <View style={styles.inputContainer}>
                      <Ionicons name="mail" size={20} color="#6B7280" style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        placeholder="Enter your email address"
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        onFocus={() => setEmailHintVisible(true)}
                        onBlur={() => setEmailHintVisible(false)}
                      />
                    </View>
                    {emailHintVisible && (
                      <Text style={styles.inputHint}>Email should contain @ and . symbol</Text>
                    )}
                  </Animatable.View>

                  {/* Mobile (signup only) */}
                  {!isLogin && (
                    <Animatable.View 
                      animation="fadeInUp" 
                      duration={600}
                      delay={300}
                      style={styles.formGroup}
                    >
                      <Text style={styles.label}>Mobile Number</Text>
                      <View style={styles.inputContainer}>
                        <Ionicons name="phone-portrait" size={20} color="#6B7280" style={styles.inputIcon} />
                        <TextInput
                          style={styles.input}
                          placeholder="Enter your mobile number"
                          value={phone}
                          onChangeText={setPhone}
                          keyboardType="phone-pad"
                          maxLength={10}
                        />
                        {phoneStatus.message ? (
                          <Text style={[styles.phoneStatus, { color: phoneStatus.type === 'success' ? '#2ecc71' : phoneStatus.type === 'error' ? '#e74c3c' : '#f39c12' }]}>
                            {phoneStatus.message}
                          </Text>
                        ) : null}
                      </View>
                      <Text style={styles.inputHint}>Enter 10 digit number. OTP will be sent automatically.</Text>
                    </Animatable.View>
                  )}

                  {/* Password */}
                  <Animatable.View 
                    animation="fadeInUp" 
                    duration={600}
                    delay={400}
                    style={styles.formGroup}
                  >
                    <Text style={styles.label}>Password</Text>
                    <View style={styles.inputContainer}>
                      <Ionicons name="lock-closed" size={20} color="#6B7280" style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        placeholder="Enter your password"
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry={!showPassword}
                      />
                      <TouchableOpacity onPress={togglePasswordVisibility} style={styles.togglePassword}>
                        <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={20} color="#6B7280" />
                      </TouchableOpacity>
                    </View>
                  </Animatable.View>

                  {/* OTP (signup verify) */}
                  {!isLogin && (
                    <Animatable.View 
                      animation="fadeInUp" 
                      duration={600}
                      delay={500}
                      style={styles.formGroup}
                    >
                      <Text style={styles.label}>OTP Verification</Text>
                      <View style={styles.inputContainer}>
                        <Ionicons name="shield-checkmark" size={20} color="#6B7280" style={styles.inputIcon} />
                        <TextInput
                          style={[styles.input, { paddingRight: 80 }]}
                          placeholder="Enter OTP"
                          value={otp}
                          onChangeText={setOtp}
                          keyboardType="number-pad"
                          maxLength={6}
                        />
                        <TouchableOpacity onPress={verifyOtp} style={styles.verifyOtpBtn}>
                          <Text style={styles.verifyOtpText}>Verify</Text>
                        </TouchableOpacity>
                      </View>
                      <Text style={styles.inputHint}>OTP will be sent automatically when you enter your mobile number. Valid for 5 minutes.</Text>
                      {otpStatus.message ? (
                        <View style={[styles.otpStatus, { backgroundColor: otpStatus.type === 'success' ? '#d4edda' : otpStatus.type === 'error' ? '#f8d7da' : '#fff3cd' }]}>
                          <Text style={[styles.otpStatusText, { color: otpStatus.type === 'success' ? '#155724' : otpStatus.type === 'error' ? '#721c24' : '#856404' }]}>
                            {otpStatus.message}
                          </Text>
                        </View>
                      ) : null}
                    </Animatable.View>
                  )}

                  {/* Confirm Password (only for signup) */}
                  {!isLogin && (
                    <Animatable.View 
                      animation="fadeInUp" 
                      duration={600}
                      delay={600}
                      style={styles.formGroup}
                    >
                      <Text style={styles.label}>Confirm Password</Text>
                      <View style={styles.inputContainer}>
                        <Ionicons name="lock-closed" size={20} color="#6B7280" style={styles.inputIcon} />
                        <TextInput
                          style={styles.input}
                          placeholder="Confirm your password"
                          value={confirmPassword}
                          onChangeText={setConfirmPassword}
                          secureTextEntry={!showConfirmPassword}
                        />
                        <TouchableOpacity onPress={toggleConfirmPasswordVisibility} style={styles.togglePassword}>
                          <Ionicons name={showConfirmPassword ? 'eye-off' : 'eye'} size={20} color="#6B7280" />
                        </TouchableOpacity>
                      </View>
                    </Animatable.View>
                  )}

                  {/* Gender (signup only) */}
                  {!isLogin && (
                    <Animatable.View 
                      animation="fadeInUp" 
                      duration={600}
                      delay={700}
                      style={styles.formGroup}
                    >
                      <Text style={styles.label}>Gender</Text>
                      <View style={styles.inputContainer}>
                        <Ionicons name="male-female" size={20} color="#6B7280" style={styles.inputIcon} />
                        <View style={styles.pickerContainer}>
                          <Text style={styles.pickerText}>{gender.charAt(0).toUpperCase() + gender.slice(1)}</Text>
                          <TouchableOpacity onPress={() => setModalVisible(true)}>
                            <Ionicons name="chevron-down" size={20} color="#6B7280" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </Animatable.View>
                  )}

                  {/* Form Options */}
                  {isLogin && (
                    <Animatable.View 
                      animation="fadeInUp" 
                      duration={600}
                      delay={500}
                      style={styles.formOptions}
                    >
                      <View style={styles.rememberMe}>
                        <Checkbox
                          value={rememberMe}
                          onValueChange={setRememberMe}
                          color={rememberMe ? '#138E0B' : undefined}
                        />
                        <Text style={styles.rememberMeText}>Remember me</Text>
                      </View>
                      <TouchableOpacity>
                        <Text style={styles.forgotPassword}>Forgot Password?</Text>
                      </TouchableOpacity>
                    </Animatable.View>
                  )}

                  {/* Submit Button */}
                  <Animatable.View 
                    animation="fadeInUp" 
                    duration={600}
                    delay={isLogin ? 600 : 800}
                  >
                    <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
                      <LinearGradient
                        colors={['#138E0B', '#0B4DE0']}
                        style={styles.gradientButton}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                      >
                        <Ionicons name={isLogin ? 'log-in' : 'person-add'} size={20} color="#fff" />
                        <Text style={styles.submitButtonText}>
                          {isLogin ? 'Login' : 'Sign Up'}
                        </Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </Animatable.View>

                  {/* Toggle link */}
                  <Animatable.View 
                    animation="fadeInUp" 
                    duration={600}
                    delay={isLogin ? 700 : 900}
                    style={styles.toggleLink}
                  >
                    <Text style={styles.toggleText}>
                      {isLogin ? "Don't have an account?" : "Already have an account?"}
                    </Text>
                    <TouchableOpacity onPress={toggleForm}>
                      <Text style={styles.toggleButton}>
                        {isLogin ? 'Sign Up' : 'Login'}
                      </Text>
                    </TouchableOpacity>
                  </Animatable.View>
                </View>
              </View>
            </View>
          </View>
        </ScrollView>

        {/* Gender Picker Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={modalVisible}
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Select Gender</Text>
              <TouchableOpacity
                style={styles.modalOption}
                onPress={() => {
                  setGender('male');
                  setModalVisible(false);
                }}
              >
                <Text style={styles.modalOptionText}>Male</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalOption}
                onPress={() => {
                  setGender('female');
                  setModalVisible(false);
                }}
              >
                <Text style={styles.modalOptionText}>Female</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalOption}
                onPress={() => {
                  setGender('other');
                  setModalVisible(false);
                }}
              >
                <Text style={styles.modalOptionText}>Other</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </LinearGradient>

      {/* Login Success Modal */}
      <Modal
        visible={loginSuccessVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLoginSuccessVisible(false)}
      >
        <View style={styles.successOverlay}>
          <Animatable.View animation="zoomIn" duration={350} style={styles.successCard}>
            <LinearGradient colors={["#10B981", "#059669"]} start={{x:0,y:0}} end={{x:1,y:1}} style={styles.successHeader}>
              <Ionicons name="checkmark-circle" size={56} color="#fff" />
            </LinearGradient>
            <View style={{ padding: 18, alignItems: 'center' }}>
              <Text style={styles.successTitle}>Login Successful</Text>
              <Text style={styles.successText}>Welcome back! Redirecting to your dashboard…</Text>
              <TouchableOpacity style={styles.successBtn} onPress={() => { setLoginSuccessVisible(false); try { router.replace('/userdashboard'); } catch {} }}> 
                <LinearGradient colors={["#138E0B","#0B4DE0"]} start={{x:0,y:0}} end={{x:1,y:0}} style={styles.successBtnInner}>
                  <Ionicons name="arrow-forward" size={18} color="#fff" />
                  <Text style={styles.successBtnText}>Continue</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </Animatable.View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

export default AuthScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradientBackground: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
  },
  authContainer: {
    flexDirection: 'column',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 12,
    },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 12,
  },
  authBranding: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shimmerBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: 4,
    backgroundColor: 'transparent',
    zIndex: 10,
    overflow: 'hidden',
  },
  shimmer: {
    width: '100%',
    height: '100%',
    backgroundColor: '#FF9800',
  },
  brandLogo: {
    marginBottom: 30,
    alignItems: 'center',
  },
  brandLogoText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 28,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
    letterSpacing: 1,
  },
  brandLogoAccent: {
    color: '#FF9800',
  },
  brandSubtext: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFD700',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
    marginTop: 5,
    letterSpacing: 0.5,
  },
  brandContent: {
    maxWidth: '100%',
    alignItems: 'center',
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 20,
    color: '#fff',
    textAlign: 'center',
  },
  brandDescription: {
    fontSize: 14,
    marginBottom: 24,
    color: '#fff',
    opacity: 0.9,
    textAlign: 'center',
  },
  brandFeatures: {
    marginTop: 24,
    width: '100%',
  },
  brandFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 12,
    borderRadius: 12,
  },
  featureIcon: {
    width: 36,
    height: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  featureText: {
    color: '#fff',
    fontSize: 13,
  },
  authFormContainer: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    padding: 24,
    justifyContent: 'center',
  },
  authCard: {
    maxWidth: 450,
    width: '100%',
  },
  formTitle: {
    textAlign: 'center',
    fontWeight: '700',
    marginBottom: 8,
    color: '#1A3A5F',
    fontSize: 24,
  },
  formSubtitle: {
    textAlign: 'center',
    color: '#6B7280',
    marginBottom: 20,
    fontSize: 14,
  },
  form: {
    width: '100%',
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    marginBottom: 8,
    fontWeight: '500',
    color: '#1A3A5F',
    fontSize: 13,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    backgroundColor: '#F5F9FF',
  },
  inputIcon: {
    marginLeft: 12,
    marginRight: 8,
  },
  input: {
    flex: 1,
    padding: 14,
    fontSize: 15,
  },
  inputHint: {
    fontSize: 11,
    color: '#138E0B',
    marginTop: 5,
    padding: 4,
    backgroundColor: 'rgba(19, 142, 11, 0.1)',
    borderRadius: 5,
  },
  togglePassword: {
    padding: 8,
  },
  phoneStatus: {
    marginRight: 12,
    fontSize: 11,
  },
  otpStatus: {
    marginTop: 10,
    padding: 8,
    borderRadius: 8,
    fontSize: 13,
  },
  otpStatusText: {
    fontSize: 13,
  },
  verifyOtpBtn: {
    position: 'absolute',
    right: 10,
    padding: 8,
  },
  verifyOtpText: {
    color: '#138E0B',
    fontWeight: '500',
  },
  pickerContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
  },
  pickerText: {
    fontSize: 15,
    color: '#1A3A5F',
  },
  formOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  rememberMe: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rememberMeText: {
    marginLeft: 8,
    fontSize: 13,
  },
  forgotPassword: {
    color: '#138E0B',
    fontWeight: '500',
    fontSize: 13,
  },
  submitButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 20,
  },
  gradientButton: {
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
    marginLeft: 10,
  },
  toggleLink: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  toggleText: {
    fontSize: 14,
    color: '#6B7280',
  },
  toggleButton: {
    color: '#138E0B',
    fontWeight: '600',
    marginLeft: 5,
    fontSize: 14,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    width: '80%',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalOption: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalOptionText: {
    fontSize: 15,
  },
  modalCancel: {
    padding: 12,
    marginTop: 10,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 15,
    color: '#138E0B',
    fontWeight: '500',
  },
  // Success modal styles
  successOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  successCard: {
    width: '90%',
    maxWidth: 420,
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 12,
  },
  successHeader: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
    marginTop: 6,
    textAlign: 'center',
  },
  successText: {
    fontSize: 13,
    color: '#4b5563',
    marginTop: 6,
    textAlign: 'center',
  },
  successBtn: {
    width: '100%',
    marginTop: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  successBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  successBtnText: {
    color: '#fff',
    fontWeight: '700',
    marginLeft: 8,
  },
});