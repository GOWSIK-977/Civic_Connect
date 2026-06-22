import React, { useState, useEffect, useRef } from 'react';

import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Pressable,
  Image,
  TextInput,
  Animated,
  Easing,
  Dimensions,
  Alert,
  Modal,
  StatusBar,
  Linking
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, FontAwesome, MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import {
  Poppins_400Regular,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold
} from '@expo-google-fonts/poppins';
import { useRouter } from 'expo-router';
import { LanguageProvider, useLanguage } from '../contexts/LanguageContext';

const { width, height } = Dimensions.get('window');

const CivicConnectAppInner = () => {
  const router = useRouter();
  const { t, setLanguage } = useLanguage();

  const [reportedIssues, setReportedIssues] = useState(0);
  const [resolvedIssues, setResolvedIssues] = useState(0);
  const [resolutionRate, setResolutionRate] = useState(0);
  const [responseTime, setResponseTime] = useState(0);
  const [loginModalVisible, setLoginModalVisible] = useState(false);
  const modalScale = useRef(new Animated.Value(0.9)).current;
  const [languageModalVisible, setLanguageModalVisible] = useState(false);
  const [email, setEmail] = useState('');

  // Load display fonts for crisp hero typography
  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
  });

  // Animation values
  const pulseAnim = new Animated.Value(1);

  useEffect(() => {
    // Start pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1000,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Removed fade-in animation to keep hero text static

    // Initialize counters
    updateCounters();
  }, []);

  // Animate login modal appearance
  useEffect(() => {
    if (loginModalVisible) {
      modalScale.setValue(0.9);
      Animated.spring(modalScale, {
        toValue: 1,
        useNativeDriver: true,
        friction: 7,
        tension: 90,
      }).start();
    }
  }, [loginModalVisible]);

  const updateCounters = () => {
    // Simulate counter values
    setReportedIssues(1250);
    setResolvedIssues(980);
    setResolutionRate(78);
    setResponseTime(48);
  };

  const showNotification = (message, type = 'info') => {
    Alert.alert(
      type === 'success' ? 'Success' : 'Info',
      message,
      [{ text: 'OK' }]
    );
  };

  const handleReportIssue = () => {
    router.push('/citizen-login');
  };

  const handleLoginOption = (option) => {
    setLoginModalVisible(false);
    const label = (option || '').toString().toLowerCase();
    if (label.includes('citizen')) {
      router.push('/citizen-login');
      return;
    }
    if (label.includes('admin')) {
      router.push('/AdminLogin');
      return;
    }
    Alert.alert('Coming soon', `Redirecting to ${option} login is not configured yet.`);
  };

  const handleLanguageSelect = (label) => {
    const l = (label || '').toLowerCase();
    const code = l.includes('hindi') ? 'hi' : 'en';
    try { setLanguage(code); } catch (_) {}
    setLanguageModalVisible(false);
  };

  const handleSubscribe = () => {
    if (email) {
      Alert.alert('Subscribed!', 'You will receive updates on resolved issues.');
      setEmail('');
    } else {
      Alert.alert('Error', 'Please enter your email address.');
    }
  };

  const featuresData = [
    {
      id: '1',
      icon: 'location',
      title: 'Location Tracking',
      description: 'Automatically tag issues with precise location data for faster resolution',
    },
    {
      id: '2',
      icon: 'camera',
      title: 'Photo Evidence',
      description: 'Upload images to provide clear evidence of the issue for authorities',
    },
    {
      id: '3',
      icon: 'stats-chart',
      title: 'Real-time Tracking',
      description: 'Monitor the status of your reports from submission to resolution',
    },
  ];

  const stepsData = [
    { id: '1', number: '1', title: 'Report Issue', description: 'Use our app to report an issue with details and photos' },
    { id: '2', number: '2', title: 'Automated Routing', description: 'Our system routes your report to the relevant department automatically' },
    { id: '3', number: '3', title: 'Track Progress', description: 'Monitor the status of your report through each stage of resolution' },
    { id: '4', number: '4', title: 'Issue Resolved', description: 'Receive notification when the issue has been successfully resolved' },
  ];

  const categoriesData = [
    {
      id: '1',
      icon: 'road',
      title: 'Road Maintenance',
      description: 'Report potholes, damaged roads, and missing signage to help keep our roads safe and well-maintained.',
    },
    {
      id: '2',
      icon: 'trash',
      title: 'Waste Management',
      description: 'Report overflowing bins, garbage dumping, and cleaning issues to maintain cleanliness in your area.',
    },
    {
      id: '3',
      icon: 'water',
      title: 'Water Supply',
      description: 'Report water leakage, contamination, and supply issues to ensure clean and reliable water access.',
    },
    {
      id: '4',
      icon: 'bulb',
      title: 'Street Lights',
      description: 'Report malfunctioning or damaged street lights in your area to improve safety and visibility at night.',
    },
  ];

  const statsData = [
    { id: '1', icon: 'document-text', value: reportedIssues, label: 'Issues Reported' },
    { id: '2', icon: 'checkmark-circle', value: resolvedIssues, label: 'Issues Resolved' },
    { id: '3', icon: 'stats-chart', value: `${resolutionRate}%`, label: 'Resolution Rate' },
    { id: '4', icon: 'time', value: `${responseTime}h`, label: 'Average Response Time' },
  ];

  const loginOptions = [
    { id: '1', icon: 'person', label: 'Citizen Login', subLabel: 'Report and track local issues' },
    { id: '2', icon: 'shield-checkmark', label: 'Admin Login', subLabel: 'Department & super admin access' },
  ];

  const languageOptions = [
    { id: '1', icon: 'language', label: 'English' },
    { id: '2', icon: 'language', label: 'Hindi' },
    { id: '3', icon: 'language', label: 'Bengali' },
    { id: '4', icon: 'language', label: 'Odia' },
  ];

  const footerLinks = [
    { id: '1', title: 'Home', link: 'home' },
    { id: '2', title: 'Contact', link: 'contact' },
    { id: '3', title: 'Citizen Feedback', link: 'citizenfeed' },
    { id: '4', title: 'FAQ', link: 'faq' },
  ];

  const footerServices = [
    { id: '1', title: 'Road Maintenance', link: 'road' },
    { id: '2', title: 'Water Supply', link: 'water' },
    { id: '3', title: 'Waste Management', link: 'waste' },
    { id: '4', title: 'Street Lights', link: 'lights' },
    { id: '5', title: 'Drainage Issues', link: 'drainage' },
  ];

  const renderFeature = ({ item }) => (
    <View style={styles.featureCard}>
      <LinearGradient
        colors={['#138E0B', '#0B4DE0']}
        style={styles.featureIcon}
      >
        <Ionicons name={item.icon} size={30} color="white" />
      </LinearGradient>
      <Text style={styles.featureTitle}>{item.title}</Text>
      <Text style={styles.featureDescription}>{item.description}</Text>
    </View>
  );

  const renderStep = ({ item }) => (
    <View style={styles.step}>
      <LinearGradient
        colors={['#138E0B', '#0B4DE0']}
        style={styles.stepNumber}
      >
        <Text style={styles.stepNumberText}>{item.number}</Text>
      </LinearGradient>
      <Text style={styles.stepTitle}>{item.title}</Text>
      <Text style={styles.stepDescription}>{item.description}</Text>
    </View>
  );

  const getCategoryIconName = (key) => {
    switch (key) {
      case 'road': return 'road';
      case 'trash': return 'trash-can';
      case 'water': return 'water';
      case 'bulb': return 'lightbulb-on';
      default: return 'alert-circle';
    }
  };

  const renderCategory = ({ item }) => (
    <View style={styles.categoryCard}>
      <LinearGradient
        colors={['#138E0B', '#0B4DE0']}
        style={styles.categoryImage}
      >
        <MaterialCommunityIcons name={getCategoryIconName(item.icon)} size={40} color="white" />
      </LinearGradient>
      <View style={styles.categoryContent}>
        <Text style={styles.categoryTitle}>{item.title}</Text>
        <Text style={styles.categoryDescription}>{item.description}</Text>
        <TouchableOpacity style={styles.categoryButton} onPress={handleReportIssue}>
          <Text style={styles.categoryButtonText}>Report Issue</Text>
          <Ionicons name="arrow-forward" size={16} color="#138E0B" />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderStat = ({ item }) => (
    <View style={styles.statItem}>
      <View style={styles.statIcon}>
        <Ionicons name={item.icon} size={24} color="white" />
      </View>
      <Text style={styles.statValue}>{item.value}</Text>
      <Text style={styles.statLabel}>{item.label}</Text>
    </View>
  );

  const renderLoginOption = ({ item }) => (
    <Pressable
      onPress={() => handleLoginOption(item.label)}
      style={({ pressed }) => [
        styles.loginOptionOuter,
        pressed && { transform: [{ scale: 0.98 }] },
      ]}
    >
      <LinearGradient
        colors={['#F0FFF4', '#F5F9FF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.loginOptionCard}
      >
        <View style={styles.loginOptionLeft}>
          <View style={styles.loginIconWrap}>
            <Ionicons name={item.icon} size={20} color="#138E0B" />
          </View>
          <View style={{ marginLeft: 10 }}>
            <Text style={styles.loginOptionTitle}>{item.label}</Text>
            {!!item.subLabel && <Text style={styles.loginOptionSub}>{item.subLabel}</Text>}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#6B7280" />
      </LinearGradient>
    </Pressable>
  );

  const renderLanguageOption = ({ item }) => (
    <TouchableOpacity 
      style={styles.languageOption}
      onPress={() => handleLanguageSelect(item.label)}
      activeOpacity={0.8}
    >
      <View style={styles.languageOptionIconWrap}>
        <Ionicons name={item.icon} size={18} color="#138E0B" />
      </View>
      <Text style={styles.languageOptionText}>{item.label}</Text>
      <Ionicons name="chevron-forward" size={16} color="#6B7280" style={{ marginLeft: 'auto' }} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe}>
    <ScrollView style={styles.container}>
      <StatusBar backgroundColor="#138E0B" barStyle="light-content" />
      
      {/* Header */}
      <LinearGradient colors={['#138E0B', '#0B4DE0']} style={styles.header}>
        <View style={styles.headerContent}>
          {/* Row 1: Logo */}
          <View style={styles.logoRow}>
            <View style={styles.logo}> 
              <Text style={styles.logoText}>Civic<Text style={styles.logoAccent}>Connect</Text></Text>
              <Text style={styles.logoSubtext}>Government of Jharkhand</Text>
            </View>
          </View>

          {/* Row 2: Nav (scrollable) */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.navContainer}
          >
            <TouchableOpacity style={styles.navItem}>
              <Text style={styles.navText}>{t('nav_home','Home')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navItem} onPress={() => router.push('/contact')}>
              <Text style={styles.navText}>{t('nav_contact','Contact')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navItem}><Text style={styles.navText}>{t('nav_feedback','Feedback')}</Text></TouchableOpacity>
          </ScrollView>

          {/* Row 3: Actions */}
          <View style={styles.authContainer}>
            <TouchableOpacity style={styles.languageButton} onPress={() => setLanguageModalVisible(true)}>
              <Ionicons name="language" size={18} color="white" />
              <Text style={styles.languageButtonText}>EN</Text>
            </TouchableOpacity>
            <View style={{ flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
              <TouchableOpacity style={[styles.loginButton, { paddingVertical: 4, paddingHorizontal: 10 }]} onPress={() => router.push('/citizen-login')}>
                <Ionicons name="person" size={14} color="white" />
                <Text style={[styles.loginButtonText, { fontSize: 12 }]}>Citizen Login</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.loginButton, { paddingVertical: 4, paddingHorizontal: 10, borderColor: '#FF9800' }]} onPress={() => router.push('/AdminLogin')}>
                <Ionicons name="shield-checkmark" size={14} color="#FF9800" />
                <Text style={[styles.loginButtonText, { fontSize: 12, color: '#FF9800' }]}>Admin Login</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </LinearGradient>

      {/* Hero Section */}
      <LinearGradient
        colors={['#13A538', '#0B4DE0']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroOverlay}>
        <View style={styles.heroContent}>
          <Text style={styles.heroTitle}>{t('home_title','Transform Jharkhand Together')}</Text>
          <Text style={styles.heroDescription}>
            {t('home_subtitle','Report civic issues, track their resolution, and help build a better Jharkhand. Your voice matters in shaping our community.')}
          </Text>
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <TouchableOpacity style={styles.heroButton} onPress={handleReportIssue}>
              <Ionicons name="add-circle" size={20} color="#FFFFFF" />
              <Text style={styles.heroButtonText}>{t('report_issue','Report an Issue')}</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
        </View>
      </LinearGradient>

      {/* Features Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('how_we_help','How We Help')}</Text>
        <Text style={styles.sectionSubtitle}>
          Our platform connects citizens with local government to quickly resolve community issues
        </Text>
        
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.featuresList}>
          {featuresData.map(item => (
            <View key={item.id}>
              {renderFeature({ item })}
            </View>
          ))}
        </ScrollView>

      </View>

      {/* How It Works Section */}
      <View style={[styles.section, styles.howItWorks]}>
        <Text style={styles.sectionTitle}>{t('how_it_works','How It Works')}</Text>
        <Text style={styles.sectionSubtitle}>
          Reporting civic issues has never been easier. Follow these simple steps:
        </Text>
        
        <View style={styles.stepsContainer}>
          {stepsData.map(item => (
            <View key={item.id}>
              {renderStep({ item })}
            </View>
          ))}
        </View>

      </View>

      {/* Categories Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('common_issues','Common Issues You Can Report')}</Text>
        <Text style={styles.sectionSubtitle}>
          Help us improve Jharkhand by reporting these common civic issues
        </Text>
        
        <View style={styles.categoriesContainer}>
          {categoriesData.map(item => (
            <View key={item.id}>
              {renderCategory({ item })}
            </View>
          ))}
        </View>

      </View>

      {/* Statistics Section */}
      <LinearGradient
        colors={['#138E0B', '#0B4DE0']}
        style={styles.statsSection}
      >
        <Text style={[styles.sectionTitle, styles.statsTitle]}>{t('our_impact','Our Impact')}</Text>
        <Text style={[styles.sectionSubtitle, styles.statsSubtitle]}>
          Join thousands of citizens making a difference across Jharkhand
        </Text>
        
        <View style={styles.statsContainer}>
          {statsData.map(item => (
            <View key={item.id}>
              {renderStat({ item })}
            </View>
          ))}
        </View>

      </LinearGradient>

      {/* CTA Section */}
      <View style={[styles.section, styles.ctaSection]}>
        <View style={styles.ctaContent}>
          <LinearGradient colors={['#138E0B', '#0B4DE0']} style={styles.ctaIcon}>
            <Ionicons name="rocket" size={40} color="white" />
          </LinearGradient>
          <Text style={styles.ctaTitle}>{t('cta_title','Ready to Make a Difference?')}</Text>
          <Text style={styles.ctaDescription}>{t('cta_desc','Join thousands of citizens who are transforming Jharkhand by reporting and resolving civic issues')}</Text>
          <View style={styles.ctaButtons}>
            <TouchableOpacity style={styles.ctaPrimaryButton} onPress={() => router.push('/citizen-login')}>
              <Ionicons name="person" size={20} color="white" />
              <Text style={styles.ctaPrimaryButtonText}>Citizen Login</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.ctaPrimaryButton, { backgroundColor: '#FF9800' }]} onPress={() => router.push('/AdminLogin')}>
              <Ionicons name="shield-checkmark" size={20} color="white" />
              <Text style={styles.ctaPrimaryButtonText}>Admin Login</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.ctaSecondaryButton} onPress={() => router.push('/learn-more')}>
              <Ionicons name="information-circle" size={20} color="#138E0B" />
              <Text style={styles.ctaSecondaryButtonText}>{t('cta_learn_more','Learn More')}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.ctaFeatures}>
            <View style={styles.ctaFeature}>
              <Ionicons name="shield-checkmark" size={24} color="#138E0B" />
              <Text style={styles.ctaFeatureText}>Secure & Trusted</Text>
            </View>
            <View style={styles.ctaFeature}>
              <Ionicons name="time" size={24} color="#138E0B" />
              <Text style={styles.ctaFeatureText}>Quick Response</Text>
            </View>
            <View style={styles.ctaFeature}>
              <Ionicons name="people" size={24} color="#138E0B" />
              <Text style={styles.ctaFeatureText}>Community Driven</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Login Modal */}
      <Modal animationType="slide" transparent={true} visible={loginModalVisible} onRequestClose={() => setLoginModalVisible(false)}>
        <View style={styles.modalContainer}>
          <Animated.View style={[styles.modalContent, { transform: [{ scale: modalScale }] }]}>
            <Text style={styles.modalTitle}>Welcome back</Text>
            <Text style={styles.modalSubtitle}>Select your role to sign in</Text>
            <View style={styles.loginGrid}>
              {loginOptions.map(item => (
                <View key={item.id} style={{ width: '100%' }}>{renderLoginOption({ item })}</View>
              ))}
            </View>
            <TouchableOpacity style={styles.modalCloseButton} onPress={() => setLoginModalVisible(false)}>
              <Text style={styles.modalCloseButtonText}>Close</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>

      {/* Language Modal */}
      <Modal animationType="slide" transparent={true} visible={languageModalVisible} onRequestClose={() => setLanguageModalVisible(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('language_select_title','Select Language')}</Text>
            <View>
              {languageOptions.map(item => (
                <View key={item.id}>{renderLanguageOption({ item })}</View>
              ))}
            </View>
            <TouchableOpacity style={styles.modalCloseButton} onPress={() => setLanguageModalVisible(false)}>
              <Text style={styles.modalCloseButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#138E0B',
  },
  container: {
    flex: 1,
    backgroundColor: '#F5F9FF',
  },
  header: {
    paddingTop: 10,
    paddingBottom: 12,
    paddingHorizontal: 12,
  },
  headerContent: {
    flexDirection: 'column',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  logo: {
    flexShrink: 1,
  },
  logoText: {
    fontSize: 20,
    fontWeight: '800',
    color: 'white',
  },
  logoAccent: {
    color: '#FF9800',
  },
  logoSubtext: {
    fontSize: 11,
    color: '#FFD700',
    marginTop: 2,
  },
  navContainer: {
    paddingVertical: 6,
    alignItems: 'center',
  },
  navItem: {
    marginRight: 14,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  navText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 13,
  },
  authContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 6,
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
  },
  languageButtonText: {
    color: 'white',
    marginLeft: 5,
    fontWeight: '500',
  },
  loginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  loginButtonText: {
    color: 'white',
    marginLeft: 5,
    fontWeight: '500',
  },
  hero: {
    paddingVertical: 56,
    paddingHorizontal: 16,
  },
  heroOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  heroContent: {
    alignItems: 'center',
    paddingTop: 24,
    gap: 12,
  },
  heroTitle: {
    fontSize: 34,
    fontWeight: '800',
    fontFamily: 'Poppins_800ExtraBold',
    color: '#F3F4F6',
    textAlign: 'center',
    marginBottom: 12,
    textShadowColor: 'rgb(255, 255, 255)',
    textShadowOffset: { width: 2, height: 4 },
    textShadowRadius: 10,
  },
  heroDescription: {
    fontSize: 17,
    fontFamily: 'Poppins_400Regular',
    color: '#F3F4F6',
    textAlign: 'center',
    marginBottom: 22,
    lineHeight: 24,
    paddingHorizontal: 8,
    textShadowColor: 'rgba(252, 249, 249, 0.55) 30)',
    textShadowOffset: { width: 1, height: 2 },
    textShadowRadius: 5,
  },
  heroButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF9800',
    paddingHorizontal: 26,
    paddingVertical: 14,
    borderRadius: 28,
    shadowColor: '#FF9800',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 6,
    marginTop: 10,
  },
  heroButtonText: {
    color: '#FFFFFF',
    fontFamily: 'Poppins_700Bold',
    fontWeight: '700',
    marginLeft: 10,
    fontSize: 16,
  },
  section: {
    paddingVertical: 28,
    paddingHorizontal: 16,
    backgroundColor: 'white',
  },
  sectionTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1A3A5F',
    textAlign: 'center',
    marginBottom: 10,
  },
  sectionSubtitle: {
    fontSize: 17,
    color: '#374151',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  featuresList: {
    marginHorizontal: -8,
  },
  featureCard: {
    width: width * 0.9,
    backgroundColor: '#F5F9FF',
    borderRadius: 15,
    padding: 16,
    marginHorizontal: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  featureIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  featureTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1A3A5F',
    marginBottom: 10,
    textAlign: 'center',
  },
  featureDescription: {
    fontSize: 15,
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: 22,
  },
  howItWorks: {
    backgroundColor: '#F5F9FF',
  },
  stepsContainer: {
    justifyContent: 'flex-start',
    marginHorizontal: 0,
  },
  step: {
    width: '100%',
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 16,
    marginVertical: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  stepNumber: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  stepNumberText: {
    color: 'white',
    fontSize: 24,
    fontWeight: '700',
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A3A5F',
    marginBottom: 10,
    textAlign: 'center',
  },
  stepDescription: {
    fontSize: 15,
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: 22,
  },
  categoriesContainer: {
    justifyContent: 'flex-start',
    marginHorizontal: 0,
  },
  categoryCard: {
    width: '100%',
    backgroundColor: 'white',
    borderRadius: 20,
    marginVertical: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 15,
    elevation: 5,
  },
  categoryImage: {
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryContent: {
    padding: 15,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A3A5F',
    marginBottom: 8,
  },
  categoryDescription: {
    fontSize: 15,
    color: '#4B5563',
    marginBottom: 15,
    lineHeight: 22,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: 'rgba(19, 142, 11, 0.1)',
    borderRadius: 25,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  categoryButtonText: {
    color: '#138E0B',
    fontWeight: '700',
    marginRight: 5,
  },
  statsSection: {
    paddingVertical: 28,
    paddingHorizontal: 16,
  },
  statsTitle: {
    color: 'white',
  },
  statsSubtitle: {
    color: '#FFD700',
    fontWeight: '600',
  },
  statsContainer: {
    justifyContent: 'flex-start',
    marginHorizontal: 0,
  },
  statItem: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    padding: 16,
    marginVertical: 8,
    alignItems: 'center',
  },
  statIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    color: 'white',
    marginBottom: 5,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  statLabel: {
    fontSize: 14,
    color: 'white',
    opacity: 0.9,
    fontWeight: '500',
    textAlign: 'center',
  },
  ctaSection: {
    backgroundColor: '#F5F9FF',
  },
  ctaContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.1,
    shadowRadius: 30,
    elevation: 10,
  },
  ctaIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  ctaTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A3A5F',
    marginBottom: 15,
    textAlign: 'center',
  },
  ctaDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 25,
    lineHeight: 22,
  },
  ctaButtons: {
    width: '100%',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'stretch',
    gap: 12,
    marginBottom: 20,
  },
  ctaPrimaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#138E0B',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 25,
    alignSelf: 'stretch',
  },
  ctaPrimaryButtonText: {
    color: 'white',
    fontWeight: '600',
    marginLeft: 10,
  },
  ctaSecondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#138E0B',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 25,
    alignSelf: 'stretch',
  },
  ctaSecondaryButtonText: {
    color: '#138E0B',
    fontWeight: '600',
    marginLeft: 10,
  },
  ctaFeatures: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  ctaFeature: {
    alignItems: 'center',
  },
  ctaFeatureText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1A3A5F',
    marginTop: 5,
  },
  footer: {
    backgroundColor: '#1A3A5F',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  footerContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  footerSection: {
    width: width * 0.45,
    marginBottom: 30,
  },
  footerLogo: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
    marginBottom: 15,
  },
  footerLogoAccent: {
    color: '#FF9800',
  },
  footerDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 15,
    lineHeight: 20,
  },
  socialLinks: {
    flexDirection: 'row',
  },
  socialIcon: {
    width: 35,
    height: 35,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  footerHeading: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginBottom: 15,
    paddingBottom: 5,
    borderBottomWidth: 2,
    borderBottomColor: '#FF9800',
  },
  footerLink: {
    marginBottom: 10,
  },
  footerLinkText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  newsletterForm: {
    flexDirection: 'row',
    marginTop: 10,
  },
  newsletterInput: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 5,
    paddingHorizontal: 15,
    paddingVertical: 10,
    color: 'white',
    marginRight: 10,
  },
  newsletterButton: {
    backgroundColor: '#FF9800',
    borderRadius: 5,
    padding: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerBottom: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingTop: 20,
    alignItems: 'center',
  },
  footerBottomText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: Math.min(width * 0.9, 420),
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A3A5F',
    marginBottom: 12,
    textAlign: 'center',
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F9FF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginVertical: 6,
  },
  languageOptionIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(19,142,11,0.12)',
    marginRight: 10,
  },
  languageOptionText: {
    color: '#1A3A5F',
    fontWeight: '600',
    fontSize: 14,
  },
  modalCloseButton: {
    marginTop: 14,
    backgroundColor: '#EF4444',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A3A5F',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: -10,
    marginBottom: 16,
  },
  loginGrid: {
    width: '100%',
    gap: 10,
  },
  loginOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  loginOptionText: {
    fontSize: 16,
    color: '#1A3A5F',
    marginLeft: 15,
    fontWeight: '500',
  },
  loginOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  loginOptionCardPressed: {
    backgroundColor: '#F3F4F6',
    borderColor: '#D1D5DB',
  },
  loginOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loginIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginOptionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  loginOptionSub: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  languageOptionText: {
    fontSize: 16,
    color: '#1A3A5F',
    marginLeft: 15,
    fontWeight: '500',
  },
  modalCloseButton: {
    backgroundColor: '#F5F9FF',
    borderRadius: 25,
    padding: 15,
    alignItems: 'center',
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  modalCloseButtonText: {
    color: '#1A3A5F',
    fontWeight: '600',
  },
});

const CivicConnectApp = () => (
  <LanguageProvider>
    <CivicConnectAppInner />
  </LanguageProvider>
);

export default CivicConnectApp;