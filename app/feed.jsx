import React, { useState, useRef } from 'react';

import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Animated,
  LayoutAnimation,
  UIManager
} from 'react-native';
import { Ionicons, FontAwesome, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useLanguage } from '../contexts/LanguageContext';

// Enable LayoutAnimation for Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const FAQScreen = () => {
  const router = useRouter();
  const { t } = useLanguage();
  const [activeFaq, setActiveFaq] = useState(0);

  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const animatedValues = useRef([]);

  const categories = [
    { id: 'all', name: 'All Questions' },
    { id: 'reporting', name: 'Reporting Issues' },
    { id: 'account', name: 'Account & Profile' },
    { id: 'privacy', name: 'Privacy & Security' },
    { id: 'process', name: 'Department Process' }
  ];

  const faqs = [
    {
      id: 1,
      question: 'What is CivicConnect?',
      answer: 'CivicConnect is an innovative digital platform launched by the Government of Jharkhand to enable citizens to report civic issues in their communities. It serves as a bridge between residents and local government departments, facilitating efficient reporting and resolution of problems related to infrastructure, sanitation, utilities, and more.',
      category: 'all'
    },
    {
      id: 2,
      question: 'How do I report an issue?',
      answer: `Reporting an issue is simple:
1. From the Home page, click on "Report an Issue"
2. Select the appropriate category for your issue
3. Provide specific details about the problem
4. Add the exact location using our interactive map
5. Attach photos or videos as evidence
6. Submit your report

Your report is automatically routed to the correct department for action.`,
      category: 'reporting'
    },
    {
      id: 3,
      question: 'Can I track my report?',
      answer: 'Yes, you can track your report in real-time. After submitting an issue, you will receive a unique tracking ID. Use the "Track Status" option on our website or mobile app to see progress updates, department actions, and estimated resolution time. You will also receive notifications at key stages of the resolution process.',
      category: 'reporting'
    },
    {
      id: 4,
      question: 'What types of issues can I report?',
      answer: `You can report various civic issues including:
• Road damage and potholes
• Water supply problems
• Waste management and garbage collection issues
• Malfunctioning street lights
• Drainage and sewerage problems
• Parks and public space maintenance
• Illegal construction and encroachments`,
      category: 'reporting'
    },
    {
      id: 5,
      question: 'What data is collected?',
      answer: `We collect essential information to effectively resolve issues:
• Your contact information (name, email, phone - optional)
• Location details of the reported issue
• Photos/videos of the problem
• Description of the issue
• Category and priority level

All data is protected using industry-standard security practices and encryption protocols.`,
      category: 'privacy'
    },
    {
      id: 6,
      question: 'Who can see my report?',
      answer: 'Your report is primarily visible to relevant government officials responsible for addressing the specific issue. Some information may be shared with other residents in your area to create awareness about ongoing civic works. However, personal identifiers are never publicly displayed without your consent. Aggregated, non-personal data may be used for statistical analysis and transparency reports.',
      category: 'privacy'
    },
    {
      id: 7,
      question: 'How long does it take to resolve an issue?',
      answer: `Resolution time varies based on:
• Type and complexity of the issue
• Department workload and resources
• Weather conditions (for outdoor repairs)
• Availability of materials and equipment

Simple issues may be resolved within 24-48 hours, while complex infrastructure problems might take several weeks. You can check the expected timeline in your tracking dashboard.`,
      category: 'process'
    },
    {
      id: 8,
      question: 'Is there a mobile app available?',
      answer: 'Yes, CivicConnect is available as a mobile app for both Android and iOS devices. You can download it from the Google Play Store or Apple App Store. The mobile app offers all the features of the web platform with additional capabilities like offline reporting, push notifications, and camera integration for easier issue documentation.',
      category: 'account'
    },
    {
      id: 9,
      question: 'What if my issue is not resolved satisfactorily?',
      answer: `If you are not satisfied with the resolution:
1. You can reopen the ticket with additional comments
2. Escalate the issue to a higher authority within the department
3. Contact our support team for assistance
4. Use the feedback system to rate the resolution quality

Persistent issues may be flagged for special attention by supervisory staff.`,
      category: 'process'
    }
  ];

  // Initialize animated values
  if (animatedValues.current.length === 0) {
    faqs.forEach((_, index) => {
      animatedValues.current[index] = new Animated.Value(0);
    });
  }

  const toggleFaq = (index) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setActiveFaq(activeFaq === index ? null : index);
  };

  const filterFaqs = () => {
    return faqs.filter(faq => {
      const matchesSearch = searchTerm === '' || 
        faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
        faq.answer.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesCategory = activeCategory === 'all' || faq.category === activeCategory;
      
      return matchesSearch && matchesCategory;
    });
  };

  const filteredFaqs = filterFaqs();

  const renderAnswerWithFormatting = (answer) => {
    const lines = answer.split('\n');
    return lines.map((line, index) => {
      if (line.trim() === '') return null;
      
      // Check if line starts with a number or bullet
      if (/^\d+\./.test(line.trim()) || line.trim().startsWith('•')) {
        return (
          <View key={index} style={styles.listItem}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.answerText}>{line.replace(/^\d+\.\s*|^•\s*/, '')}</Text>
          </View>
        );
      }
      
      return (
        <Text key={index} style={[styles.answerText, index > 0 && styles.answerParagraph]}>
          {line}
        </Text>
      );
    });
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <LinearGradient colors={["#138E0B", "#0B4DE0"]} style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
            <Text style={styles.backButtonText}>Back to Home</Text>
          </TouchableOpacity>
          <View style={styles.logo}>
            <Ionicons name="hands" size={28} color="#FF9800" />
            <Text style={styles.logoText}>Civic<Text style={styles.logoAccent}>Connect</Text></Text>
          </View>
        </View>
      </LinearGradient>

      {/* Hero Section */}
      <LinearGradient colors={["#13A538", "#0B4DE0"]} start={{x:0,y:0}} end={{x:1,y:1}} style={styles.hero}>
        <Text style={styles.heroTitle}>{t('faq_title','Frequently Asked Questions')}</Text>
        <Text style={styles.heroSubtitle}>
          {t('faq_subtitle','Find answers about reporting, tracking, and resolving civic issues in Jharkhand')}
        </Text>
        
        {/* Search Box */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#6B7280" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search for questions..."
            value={searchTerm}
            onChangeText={setSearchTerm}
            placeholderTextColor="#6B7280"
          />
        </View>
      </LinearGradient>

      {/* Main Content */}
      <View style={styles.mainContent}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t('faq_how_help','How Can We Help You?')}</Text>
          <Text style={styles.sectionSubtitle}>
            {t('faq_subtitle','Find answers about reporting, tracking, and resolving civic issues in Jharkhand')}
          </Text>
        </View>

        {/* Categories */}
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.categoriesContainer}
          contentContainerStyle={styles.categoriesContent}
        >
          {categories.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={[
                styles.categoryButton,
                activeCategory === category.id && styles.categoryButtonActive
              ]}
              onPress={() => setActiveCategory(category.id)}
            >
              <Text style={[
                styles.categoryButtonText,
                activeCategory === category.id && styles.categoryButtonTextActive
              ]}>
                {category.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* FAQ Items */}
        <View style={styles.faqContainer}>
          {filteredFaqs.length > 0 ? (
            filteredFaqs.map((faq, index) => (
              <TouchableOpacity
                key={faq.id}
                style={[
                  styles.faqItem,
                  activeFaq === index && styles.faqItemActive
                ]}
                onPress={() => toggleFaq(index)}
                activeOpacity={0.7}
              >
                <View style={styles.faqQuestion}>
                  <Text style={styles.faqQuestionText}>{faq.question}</Text>
                  <Ionicons 
                    name={activeFaq === index ? "chevron-up" : "chevron-down"} 
                    size={20} 
                    color="#138E0B" 
                  />
                </View>
                {activeFaq === index && (
                  <View style={styles.faqAnswer}>
                    {renderAnswerWithFormatting(faq.answer)}
                  </View>
                )}
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.noResults}>
              <Ionicons name="search" size={48} color="#6B7280" />
              <Text style={styles.noResultsText}>{t('faq_no_results','No questions found')}</Text>
              <Text style={styles.noResultsSubtext}>
                {t('faq_no_results_hint','Try adjusting your search or filter criteria')}
              </Text>
            </View>
          )}
        </View>

        {/* Contact Section */}
        <View style={styles.contactSection}>
          <Text style={styles.contactTitle}>{t('still_questions','Still have questions?')}</Text>
          <Text style={styles.contactText}>
            {t('still_questions_text','Cannot find the answer you are looking for? Please reach out to our friendly support team.')}
          </Text>
          <TouchableOpacity onPress={() => router.push('/contact')} style={{ width: '100%', maxWidth: 320, borderRadius: 25, overflow: 'hidden' }}>
            <LinearGradient colors={["#138E0B", "#0B4DE0"]} start={{x:0,y:0}} end={{x:1,y:1}} style={styles.contactButtonInner}>
              <Text style={styles.contactButtonText}>{t('contact_support','Contact Support')}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.footerContent}>
          <View style={styles.footerSection}>
            <Text style={styles.footerTitle}>About CivicConnect</Text>
            <Text style={styles.footerText}>
              CivicConnect is an initiative by the Government of Jharkhand to improve citizen engagement and streamline civic issue resolution.
            </Text>
            <View style={styles.socialLinks}>
              <TouchableOpacity style={styles.socialLink}>
                <Ionicons name="logo-facebook" size={20} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialLink}>
                <Ionicons name="logo-twitter" size={20} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialLink}>
                <Ionicons name="logo-instagram" size={20} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.socialLink}>
                <Ionicons name="logo-youtube" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.footerSection}>
            <Text style={styles.footerTitle}>Contact Info</Text>
            <Text style={styles.footerText}>
              <Ionicons name="location" size={14} color="#fff" /> Project Building, Dhurwa, Ranchi, Jharkhand 834004
            </Text>
            <Text style={styles.footerText}>
              <Ionicons name="call" size={14} color="#fff" /> +91 XXX XXX XXXX
            </Text>
            <Text style={styles.footerText}>
              <Ionicons name="mail" size={14} color="#fff" /> support@civicconnectjh.gov.in
            </Text>
          </View>
        </View>

        <View style={styles.footerBottom}>
          <Text style={styles.footerCopyright}>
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
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  backButtonText: {
    color: '#fff',
    marginLeft: 8,
    fontWeight: '600',
  },
  logo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
    marginLeft: 10,
  },
  logoAccent: {
    color: '#FF9800',
  },
  hero: {
    padding: 30,
    alignItems: 'center',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 10,
  },
  heroSubtitle: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    opacity: 0.9,
    lineHeight: 22,
    marginBottom: 20,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 12,
    width: '100%',
    maxWidth: 600,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1A3A5F',
  },
  mainContent: {
    padding: 20,
  },
  sectionHeader: {
    alignItems: 'center',
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A3A5F',
    marginBottom: 10,
    textAlign: 'center',
  },
  sectionSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  categoriesContainer: {
    marginBottom: 30,
  },
  categoriesContent: {
    paddingHorizontal: 5,
  },
  categoryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 25,
    marginHorizontal: 5,
  },
  categoryButtonActive: {
    backgroundColor: '#138E0B',
    borderColor: 'transparent',
  },
  categoryButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1A3A5F',
  },
  categoryButtonTextActive: {
    color: '#fff',
  },
  faqContainer: {
    marginBottom: 30,
  },
  faqItem: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  faqItemActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 5,
  },
  faqQuestion: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  faqQuestionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A3A5F',
    flex: 1,
    marginRight: 10,
  },
  faqAnswer: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  answerText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  answerParagraph: {
    marginTop: 10,
  },
  listItem: {
    flexDirection: 'row',
    marginTop: 5,
  },
  bullet: {
    color: '#6B7280',
    marginRight: 8,
  },
  noResults: {
    alignItems: 'center',
    padding: 40,
  },
  noResultsText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 10,
  },
  noResultsSubtext: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 5,
    textAlign: 'center',
  },
  contactSection: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 30,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  contactTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A3A5F',
    marginBottom: 10,
    textAlign: 'center',
  },
  contactText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  contactButton: {
    backgroundColor: '#138E0B',
    borderRadius: 25,
    shadowColor: '#138E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 4,
  },
  contactButtonInner: {
    paddingHorizontal: 30,
    paddingVertical: 12,
    alignItems: 'center',
  },
  contactButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    backgroundColor: '#1A3A5F',
    padding: 30,
    marginTop: 20,
  },
  footerContent: {
    flexDirection: Platform.OS === 'web' ? 'row' : 'column',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  footerSection: {
    flex: 1,
    marginBottom: 20,
  },
  footerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 10,
  },
  footerText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 8,
    lineHeight: 16,
  },
  socialLinks: {
    flexDirection: 'row',
    marginTop: 10,
  },
  socialLink: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  footerBottom: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    paddingTop: 20,
    alignItems: 'center',
  },
  footerCopyright: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
  },
});

export default FAQScreen;