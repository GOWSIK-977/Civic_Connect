import { View, Text, StyleSheet } from 'react-native';

export default function ContactScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>📍 Contact Us</Text>
      <Text style={styles.text}>Email: info@company.com</Text>
      <Text style={styles.text}>Phone: +1 (555) 123-4567</Text>
      <Text style={styles.text}>Address: 123 Main St, City, State 12345</Text>
      
      <View style={styles.mapPlaceholder}>
        <Text style={styles.mapText}>🌐 View on Google Maps</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  text: {
    fontSize: 16,
    marginBottom: 10,
  },
  mapPlaceholder: {
    marginTop: 20,
    height: 200,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
  },
  mapText: {
    fontSize: 16,
    color: '#666',
  },
});