import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';

const SERVICES = [
  { id: '1', name: 'Home Cleaning', icon: '🧹', price: '$50/hr' },
  { id: '2', name: 'Plumbing', icon: '🔧', price: '$80/hr' },
  { id: '3', name: 'Electrical', icon: '⚡', price: '$90/hr' },
  { id: '4', name: 'Painting', icon: '🎨', price: '$40/hr' },
];

export default function ServicesScreen() {
  return (
    <ScrollView style={styles.container}>
      <Text style={styles.header}>Our Services</Text>
      <View style={styles.grid}>
        {SERVICES.map((srv) => (
          <TouchableOpacity key={srv.id} style={styles.card}>
            <Text style={styles.icon}>{srv.icon}</Text>
            <Text style={styles.name}>{srv.name}</Text>
            <Text style={styles.price}>{srv.price}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 20 },
  header: { fontSize: 28, fontWeight: 'bold', color: '#0f172a', marginBottom: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: { width: '48%', backgroundColor: 'white', padding: 20, borderRadius: 12, marginBottom: 15, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  icon: { fontSize: 40, marginBottom: 10 },
  name: { fontSize: 16, fontWeight: '600', color: '#334155' },
  price: { fontSize: 14, color: '#64748b', marginTop: 5 }
});
