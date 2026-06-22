import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Dimensions,
  StatusBar,
  Animated,
  Easing
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, FontAwesome5, MaterialIcons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

const LearnMoreScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    // Start animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        easing: Easing.ease,
        useNativeDriver: true,
      }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(floatAnim, {
            toValue: 1,
            duration: 3000,
            easing: Easing.easeInOut,
            useNativeDriver: true,
          }),
          Animated.timing(floatAnim, {
            toValue: 0,
            duration: 3000,
            easing: Easing.easeInOut,
            useNativeDriver: true,
          }),
        ])
      )
    ]).start();
  }, [fadeAnim, floatAnim]);

  const handleSubscribe = () => {
    if (email) {
      Alert.alert('Subscribed!', 'You will receive updates on resolved issues.');
      setEmail('');
    } else {
      Alert.alert('Error', 'Please enter your email address.');
    }
  };

  const contentData = [
    {
      id: '1',
      icon: 'lightbulb',
      title: 'Our Mission',
      description: 'CivicConnect aims to bridge the gap between citizens and government by providing a seamless platform for reporting and resolving civic issues across Jharkhand.',
      features: [
        'Transparent governance',
        'Citizen empowerment',
        'Efficient issue resolution',
        'Real-time tracking'
      ]
    },
    {
      id: '2',
      icon: 'cog',
      title: 'How It Works',
      description: 'Our platform uses advanced technology to streamline the process of civic issue reporting and resolution, making it easier for both citizens and government officials.',
      features: [
        'Smart issue categorization',
        'Automated routing',
        'GPS location tracking',
        'Photo evidence support'
      ]
    },
    {
      id: '3',
      icon: 'shield-checkmark',
      title: 'Security & Privacy',
      description: 'We prioritize the security and privacy of our users with state-of-the-art encryption and data protection measures.',
      features: [
        'End-to-end encryption',
        'Secure data storage',
        'Privacy protection',
        'Regular security audits'
      ]
    }
  ];

  const processSteps = [
    { id: '1', number: '1', title: 'Issue Submission', description: 'Citizens report issues with photos, location, and detailed descriptions through our user-friendly interface.' },
    { id: '2', number: '2', title: 'Smart Routing', description: 'Our AI system automatically categorizes and routes issues to the appropriate government department.' },
    { id: '3', number: '3', title: 'Department Action', description: 'Government officials receive notifications and take necessary action to resolve the reported issues.' },
    { id: '4', number: '4', title: 'Resolution & Feedback', description: 'Citizens receive updates and can provide feedback on the resolution quality and timeliness.' }
  ];

  const benefitsData = [
    { id: '1', icon: 'people', title: 'For Citizens', description: 'Easy reporting, real-time tracking, and faster resolution of civic issues in your neighborhood.' },
    { id: '2', icon: 'business', title: 'For Government', description: 'Streamlined workflow, better resource allocation, and improved citizen satisfaction scores.' },
    { id: '3', icon: 'trending-up', title: 'For Communities', description: 'Cleaner neighborhoods, better infrastructure, and stronger community-government relationships.' },
    { id: '4', icon: 'phone-portrait', title: 'Mobile Access', description: 'Report issues on-the-go with our mobile-responsive platform available 24/7.' },
    { id: '5', icon: 'analytics', title: 'Data Insights', description: 'Comprehensive analytics help identify patterns and improve urban planning decisions.' },
    { id: '6', icon: 'hand-left', title: 'Transparency', description: 'Open communication and transparent processes build trust between citizens and government.' }
  ];

  const footerLinks = [
    { id: '1', title: 'Road Maintenance', link: 'road' },
    { id: '2', title: 'Water Supply', link: 'water' },
    { id: '3', title: 'Waste Management', link: 'waste' },
    { id: '4', title: 'Street Lights', link: 'lights' },
    { id: '5', title: 'Drainage Issues', link: 'drainage' }
  ];

  const contactInfo = [
    { id: '1', text: 'Email: info@civicconnect.jh.gov.in' },
    { id: '2', text: 'Phone: +91-XXX-XXXXXXX' },
    { id: '3', text: 'Address: Government of Jharkhand' },
    { id: '4', text: 'Emergency: 24/7 Support' }
  ];

  const floatInterpolate = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -10]
  });

  const animatedStyle = {
    transform: [{ translateY: floatInterpolate }]
  };

  const renderContentCard = ({ item }) => (
    <Animated.View style={[styles.contentCard, animatedStyle]}>
      <LinearGradient
        colors={['#138E0B', '#0B4DE0']}
        style={styles.cardIcon}
      >
        <Ionicons name={item.icon} size={30} color="white" />
      </LinearGradient>
      <Text style={styles.cardTitle}>{item.title}</Text>
      <Text style={styles.cardDescription}>{item.description}</Text>
      <View style={styles.cardFeatures}>
        {item.features.map((feature, index) => (
          <View key={index} style={styles.featureItem}>
            <Ionicons name="checkmark" size={16} color="#138E0B" />
            <Text style={styles.featureText}>{feature}</Text>
          </View>
        ))}
      </View>
    </Animated.View>
  );

  const renderProcessStep = ({ item }) => (
    <View style={styles.processStep}>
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

  const renderBenefitItem = ({ item }) => (
    <Animated.View style={[styles.benefitItem, animatedStyle]}>
      <LinearGradient
        colors={['#138E0B', '#0B4DE0']}
        style={styles.benefitIcon}
      >
        <Ionicons name={item.icon} size={24} color="white" />
      </LinearGradient>
      <Text style={styles.benefitTitle}>{item.title}</Text>
      <Text style={styles.benefitDescription}>{item.description}</Text>
    </Animated.View>
  );

  return (
    <ScrollView style={styles.container}>
      <StatusBar backgroundColor="#138E0B" barStyle="light-content" />
      
      {/* Header */}
      <LinearGradient
        colors={['#138E0B', '#0B4DE0']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>Civic<Text style={styles.logoAccent}>Connect</Text></Text>
            <Text style={styles.logoSubtext}>Government of Jharkhand</Text>
          </View>
          
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={20} color="white" />
            <Text style={styles.backButtonText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Hero Section */}
      <LinearGradient
        colors={['#138E0B', '#0B4DE0']}
        style={styles.hero}
      >
        <Animated.View style={[styles.heroContent, { opacity: fadeAnim }]}>
          <Text style={styles.heroTitle}>Learn More About CivicConnect</Text>
          <Text style={styles.heroDescription}>
            Discover how our innovative platform is transforming civic engagement and issue resolution across Jharkhand
          </Text>
        </Animated.View>
      </LinearGradient>

      {/* Main Content */}
      <View style={styles.mainContent}>
        <View style={styles.contentGrid}>
          {contentData.map(item => (
            <Animated.View key={item.id} style={[styles.contentCard, animatedStyle]}>
              <LinearGradient
                colors={['#138E0B', '#0B4DE0']}
                style={styles.cardIcon}
              >
                <Ionicons name={item.icon} size={30} color="white" />
              </LinearGradient>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardDescription}>{item.description}</Text>
              <View style={styles.cardFeatures}>
                {item.features.map((feature, index) => (
                  <View key={index} style={styles.featureItem}>
                    <Ionicons name="checkmark" size={16} color="#138E0B" />
                    <Text style={styles.featureText}>{feature}</Text>
                  </View>
                ))}
              </View>
            </Animated.View>
          ))}
        </View>
      </View>

      {/* Process Section */}
      <LinearGradient
        colors={['#F5F9FF', '#e8f1ff']}
        style={styles.processSection}
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Our Process</Text>
          <Text style={styles.sectionSubtitle}>
            From issue reporting to resolution, we ensure a smooth and transparent process for all stakeholders
          </Text>
          
          <View style={styles.processSteps}>
            {processSteps.map(item => (
              <View key={item.id} style={styles.processStep}>
                <LinearGradient
                  colors={['#138E0B', '#0B4DE0']}
                  style={styles.stepNumber}
                >
                  <Text style={styles.stepNumberText}>{item.number}</Text>
                </LinearGradient>
                <Text style={styles.stepTitle}>{item.title}</Text>
                <Text style={styles.stepDescription}>{item.description}</Text>
              </View>
            ))}
          </View>
        </View>
      </LinearGradient>

      {/* Benefits Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Benefits for Everyone</Text>
        <Text style={styles.sectionSubtitle}>
          Our platform creates value for citizens, government officials, and the community as a whole
        </Text>
        
        <View style={styles.benefitsGrid}>
          {benefitsData.map(item => (
            <Animated.View key={item.id} style={[styles.benefitItem, animatedStyle]}>
              <LinearGradient
                colors={['#138E0B', '#0B4DE0']}
                style={styles.benefitIcon}
              >
                <Ionicons name={item.icon} size={24} color="white" />
              </LinearGradient>
              <Text style={styles.benefitTitle}>{item.title}</Text>
              <Text style={styles.benefitDescription}>{item.description}</Text>
            </Animated.View>
          ))}
        </View>
      </View>

      {/* CTA Section */}
      <LinearGradient
        colors={['#138E0B', '#0B4DE0']}
        style={styles.ctaSection}
      >
        <View style={styles.ctaContent}>
          <Text style={styles.ctaTitle}>Ready to Get Started?</Text>
          <Text style={styles.ctaDescription}>
            Join thousands of citizens who are already making a difference in their communities
          </Text>
          
          <View style={styles.ctaButtons}>
            <TouchableOpacity style={styles.ctaPrimaryButton}>
              <Ionicons name="play" size={20} color="white" />
              <Text style={styles.ctaPrimaryButtonText}>Report an Issue</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.ctaSecondaryButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="home" size={20} color="white" />
              <Text style={styles.ctaSecondaryButtonText}>Back to Home</Text>
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.footerContent}>
          <View style={styles.footerSection}>
            <Text style={styles.footerLogo}>Civic<Text style={styles.footerLogoAccent}>Connect</Text></Text>
            <Text style={styles.footerDescription}>
              An initiative by Government of Jharkhand to improve civic engagement and issue resolution across the state.
            </Text>
            
            <View style={styles.socialLinks}>
              <TouchableOpacity style={styles.socialIcon}>
                <Ionicons name="logo-facebook" size={20} color="white" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialIcon}>
                <Ionicons name="logo-twitter" size={20} color="white" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialIcon}>
                <Ionicons name="logo-instagram" size={20} color="white" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialIcon}>
                <Ionicons name="logo-linkedin" size={20} color="white" />
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.footerSection}>
            <Text style={styles.footerHeading}>Services</Text>
            {footerLinks.map(item => (
              <TouchableOpacity key={item.id} style={styles.footerLink}>
                <Text style={styles.footerLinkText}>{item.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
          
          <View style={styles.footerSection}>
            <Text style={styles.footerHeading}>Contact Info</Text>
            {contactInfo.map(item => (
              <TouchableOpacity key={item.id} style={styles.footerLink}>
                <Text style={styles.footerLinkText}>{item.text}</Text>
              </TouchableOpacity>
            ))}
          </View>
          
          <View style={styles.footerSection}>
            <Text style={styles.footerHeading}>Newsletter</Text>
            <Text style={styles.footerDescription}>
              Subscribe to our newsletter for updates on resolved issues and improvements in your area.
            </Text>
            
            <View style={styles.newsletterForm}>
              <TextInput
                style={styles.newsletterInput}
                placeholder="Your Email Address"
                placeholderTextColor="#999"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
              />
              <TouchableOpacity style={styles.newsletterButton} onPress={handleSubscribe}>
                <Ionicons name="paper-plane" size={20} color="white" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
        
        <View style={styles.footerBottom}>
          <Text style={styles.footerBottomText}>
            © 2023 CivicConnect - Government of Jharkhand. All rights reserved.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F9FF',
  },
  header: {
    paddingVertical: 15,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: {
    flex: 1,
  },
  logoText: {
    fontSize: 22,
    fontWeight: '800',
    color: 'white',
  },
  logoAccent: {
    color: '#FF9800',
  },
  logoSubtext: {
    fontSize: 12,
    color: '#FFD700',
    marginTop: 2,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 25,
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  backButtonText: {
    color: 'white',
    fontWeight: '600',
    marginLeft: 8,
  },
  hero: {
    paddingVertical: 50,
    paddingHorizontal: 20,
  },
  heroContent: {
    alignItems: 'center',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: 'white',
    textAlign: 'center',
    marginBottom: 15,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  heroDescription: {
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
    lineHeight: 22,
  },
  mainContent: {
    paddingVertical: 50,
    paddingHorizontal: 20,
  },
  contentGrid: {
    marginBottom: 40,
  },
  contentCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 25,
    marginBottom: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 5,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
  },
  cardIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A3A5F',
    marginBottom: 15,
  },
  cardDescription: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
    marginBottom: 20,
  },
  cardFeatures: {
    marginTop: 10,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  featureText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 10,
  },
  section: {
    paddingVertical: 50,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A3A5F',
    textAlign: 'center',
    marginBottom: 10,
  },
  sectionSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 22,
  },
  processSection: {
    paddingVertical: 50,
  },
  processSteps: {
    marginTop: 30,
  },
  processStep: {
    alignItems: 'center',
    marginBottom: 40,
  },
  stepNumber: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 5,
    borderColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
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
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  benefitsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 30,
  },
  benefitItem: {
    width: width * 0.45 - 25,
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 15,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
  },
  benefitIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    shadowColor: '#138E0B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  benefitTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A3A5F',
    marginBottom: 10,
    textAlign: 'center',
  },
  benefitDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  ctaSection: {
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  ctaContent: {
    alignItems: 'center',
  },
  ctaTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: 'white',
    textAlign: 'center',
    marginBottom: 15,
  },
  ctaDescription: {
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
    marginBottom: 30,
    opacity: 0.95,
    lineHeight: 22,
  },
  ctaButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  ctaPrimaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF9800',
    paddingHorizontal: 25,
    paddingVertical: 15,
    borderRadius: 25,
    marginRight: 15,
    borderWidth: 2,
    borderColor: '#FF9800',
  },
  ctaPrimaryButtonText: {
    color: 'white',
    fontWeight: '600',
    marginLeft: 10,
  },
  ctaSecondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
    paddingHorizontal: 25,
    paddingVertical: 15,
    borderRadius: 25,
  },
  ctaSecondaryButtonText: {
    color: 'white',
    fontWeight: '600',
    marginLeft: 10,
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
});

export default LearnMoreScreen;