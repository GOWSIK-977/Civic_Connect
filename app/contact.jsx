import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Linking,
  TextInput,
  Dimensions,
  StatusBar,
  Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, FontAwesome5, MaterialIcons } from '@expo/vector-icons';
import MapView, { Marker } from 'react-native-maps';

const { width, height } = Dimensions.get('window');

const ContactScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');

  const handleCall = (phoneNumber) => {
    Linking.openURL(`tel:${phoneNumber}`).catch(err => {
      Alert.alert('Error', 'Unable to make a call');
    });
  };

  const handleEmail = (emailAddress) => {
    Linking.openURL(`mailto:${emailAddress}`).catch(err => {
      Alert.alert('Error', 'Unable to open email client');
    });
  };

  const handleSubscribe = () => {
    if (email) {
      Alert.alert('Subscribed!', 'You will receive updates on resolved issues.');
      setEmail('');
    } else {
      Alert.alert('Error', 'Please enter your email address.');
    }
  };

  const contactData = [
    {
      id: '1',
      icon: 'call',
      title: 'Phone',
      items: [
        { icon: 'call', text: '+91 651 221 1202', action: () => handleCall('+916512211202') },
        { icon: 'call-outline', text: 'Toll Free: 1906', action: () => handleCall('1906') },
        { icon: 'help-buoy', text: 'Helpline: 104', action: () => handleCall('104') }
      ]
    },
    {
      id: '2',
      icon: 'mail',
      title: 'Email',
      items: [
        { icon: 'mail', text: 'info@jharkhand.gov.in', action: () => handleEmail('info@jharkhand.gov.in') },
        { icon: 'mail', text: 'grievance@jharkhand.gov.in', action: () => handleEmail('grievance@jharkhand.gov.in') },
        { icon: 'mail', text: 'cm@jharkhand.gov.in', action: () => handleEmail('cm@jharkhand.gov.in') }
      ]
    },
    {
      id: '3',
      icon: 'location',
      title: 'Address',
      items: [
        { icon: 'business', text: 'Project Building, 3rd Floor' },
        { icon: 'navigate', text: 'Dhurwa, Ranchi' },
        { icon: 'pin', text: 'Jharkhand - 834004' }
      ]
    }
  ];

  const officeHours = [
    { id: '1', day: 'Monday - Friday', time: '9:30 AM - 6:00 PM' },
    { id: '2', day: 'Saturday', time: '10:00 AM - 2:00 PM' },
    { id: '3', day: 'Sunday', time: 'Closed' },
    { id: '4', day: 'Emergency Services', time: '24/7 Available' }
  ];

  const footerLinks = [
    { id: '1', title: 'Home', link: 'home' },
    { id: '2', title: 'Contact', link: 'contact' },
    { id: '3', title: 'Citizen Feedback', link: 'citizenfeed' },
    { id: '4', title: 'FAQ', link: 'faq' }
  ];

  const footerServices = [
    { id: '1', title: 'Road Maintenance', link: 'road' },
    { id: '2', title: 'Water Supply', link: 'water' },
    { id: '3', title: 'Waste Management', link: 'waste' },
    { id: '4', title: 'Street Lights', link: 'lights' }
  ];

  const region = {
    latitude: 23.353408478953535,
    longitude: 85.28122697485228,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  };

  const renderContactCard = ({ item }) => (
    <View style={styles.contactCard}>
      <LinearGradient
        colors={['#138E0B', '#0B4DE0']}
        style={styles.contactIcon}
      >
        <Ionicons name={item.icon} size={30} color="white" />
      </LinearGradient>
      <Text style={styles.contactTitle}>{item.title}</Text>
      {item.items.map((info, index) => (
        <TouchableOpacity 
          key={index} 
          style={styles.contactInfo}
          onPress={info.action}
          disabled={!info.action}
        >
          <Ionicons name={info.icon} size={16} color="#6B7280" />
          <Text style={styles.contactText}>{info.text}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderOfficeHour = ({ item }) => (
    <View style={styles.hourItem}>
      <Text style={styles.hourDay}>{item.day}</Text>
      <Text style={styles.hourTime}>{item.time}</Text>
    </View>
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
          
          <View style={styles.navContainer}>
            <TouchableOpacity 
              style={styles.navItem}
              onPress={() => navigation.navigate('Home')}
            >
              <Text style={styles.navText}>Home</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.navItem}
              onPress={() => navigation.navigate('Feedback')}
            >
              <Text style={styles.navText}>Feedback</Text>
            </TouchableOpacity>
          </View>
          
          <TouchableOpacity 
            style={styles.loginButton}
            onPress={() => navigation.navigate('Login')}
          >
            <Ionicons name="person" size={20} color="white" />
            <Text style={styles.loginButtonText}>Login</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Hero Section */}
      <LinearGradient
        colors={['#138E0B', '#0B4DE0']}
        style={styles.hero}
      >
        <View style={styles.heroContent}>
          <Text style={styles.heroTitle}>Contact Us</Text>
          <Text style={styles.heroDescription}>
            Get in touch with the Government of Jharkhand. We're here to assist you with any queries or concerns.
          </Text>
        </View>
      </LinearGradient>

      {/* Contact Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Get In Touch</Text>
        <Text style={styles.sectionSubtitle}>
          Reach out to us through any of the following channels
        </Text>
        
        <View style={styles.contactGrid}>
          {contactData.map(item => (
            <View key={item.id} style={styles.contactCard}>
              <LinearGradient
                colors={['#138E0B', '#0B4DE0']}
                style={styles.contactIcon}
              >
                <Ionicons name={item.icon} size={30} color="white" />
              </LinearGradient>
              <Text style={styles.contactTitle}>{item.title}</Text>
              {item.items.map((info, index) => (
                <TouchableOpacity 
                  key={index} 
                  style={styles.contactInfo}
                  onPress={info.action}
                  disabled={!info.action}
                >
                  <Ionicons name={info.icon} size={16} color="#6B7280" />
                  <Text style={styles.contactText}>{info.text}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>
        
        {/* Office Hours */}
        <View style={styles.officeHours}>
          <Text style={styles.officeTitle}>Office Hours</Text>
          <Text style={styles.officeSubtitle}>Our offices are open during the following hours:</Text>
          
          <View style={styles.hoursGrid}>
            {officeHours.map(item => (
              <View key={item.id} style={styles.hourItem}>
                <Text style={styles.hourDay}>{item.day}</Text>
                <Text style={styles.hourTime}>{item.time}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* Map Section */}
      <View style={styles.mapSection}>
        <Text style={styles.sectionTitle}>Our Location</Text>
        <Text style={styles.sectionSubtitle}>Visit us at our headquarters in Ranchi</Text>
        
        <View style={styles.mapContainer}>
          <MapView
            style={styles.map}
            initialRegion={region}
            zoomEnabled={true}
            scrollEnabled={true}
          >
            <Marker
              coordinate={region}
              title="Project Building"
              description="Dhurwa, Ranchi, Jharkhand - 834004"
            />
          </MapView>
        </View>
      </View>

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
            <Text style={styles.footerHeading}>Quick Links</Text>
            {footerLinks.map(item => (
              <TouchableOpacity key={item.id} style={styles.footerLink}>
                <Text style={styles.footerLinkText}>{item.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
          
          <View style={styles.footerSection}>
            <Text style={styles.footerHeading}>Services</Text>
            {footerServices.map(item => (
              <TouchableOpacity key={item.id} style={styles.footerLink}>
                <Text style={styles.footerLinkText}>{item.title}</Text>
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
  navContainer: {
    flexDirection: 'row',
    flex: 2,
    justifyContent: 'center',
  },
  navItem: {
    marginHorizontal: 10,
  },
  navText: {
    color: 'white',
    fontWeight: '500',
  },
  loginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  loginButtonText: {
    color: 'white',
    marginLeft: 5,
    fontWeight: '500',
  },
  hero: {
    paddingVertical: 40,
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
  section: {
    paddingVertical: 50,
    paddingHorizontal: 20,
    backgroundColor: 'white',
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
    marginBottom: 30,
    lineHeight: 22,
  },
  contactGrid: {
    marginBottom: 40,
  },
  contactCard: {
    backgroundColor: '#F5F9FF',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  contactIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  contactTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1A3A5F',
    marginBottom: 15,
    textAlign: 'center',
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    width: '100%',
    justifyContent: 'center',
  },
  contactText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 10,
  },
  officeHours: {
    backgroundColor: '#F5F9FF',
    borderRadius: 15,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  officeTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A3A5F',
    marginBottom: 10,
    textAlign: 'center',
  },
  officeSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  hoursGrid: {
    width: '100%',
  },
  hourItem: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  hourDay: {
    fontSize: 16,
    fontWeight: '600',
    color: '#138E0B',
    marginBottom: 5,
  },
  hourTime: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  mapSection: {
    paddingVertical: 50,
    paddingHorizontal: 20,
    backgroundColor: '#F5F9FF',
  },
  mapContainer: {
    borderRadius: 15,
    overflow: 'hidden',
    height: 300,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 5,
  },
  map: {
    width: '100%',
    height: '100%',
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

export default ContactScreen;