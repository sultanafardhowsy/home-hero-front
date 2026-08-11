import { View, Text, StyleSheet, ScrollView } from 'react-native';

export default function DashboardScreen() {
  return (
    <ScrollView style={styles.container}>
      <Text style={styles.header}>Dashboard</Text>
      
      <View style={styles.statsContainer}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Active Bookings</Text>
          <Text style={styles.statValue}>2</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Completed</Text>
          <Text style={styles.statValue}>12</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Recent Activity</Text>
      <View style={styles.activityCard}>
        <Text style={styles.activityText}>Plumbing Repair scheduled for tomorrow at 10 AM.</Text>
      </View>
      <View style={styles.activityCard}>
        <Text style={styles.activityText}>Home Cleaning completed. Please leave a review!</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 20 },
  header: { fontSize: 28, fontWeight: 'bold', color: '#0f172a', marginBottom: 20 },
  statsContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30 },
  statBox: { width: '48%', backgroundColor: '#2563eb', padding: 20, borderRadius: 12, alignItems: 'center' },
  statLabel: { color: '#e0e7ff', fontSize: 14, marginBottom: 5 },
  statValue: { color: 'white', fontSize: 28, fontWeight: 'bold' },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: '#334155', marginBottom: 15 },
  activityCard: { backgroundColor: 'white', padding: 15, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#e2e8f0' },
  activityText: { fontSize: 14, color: '#475569' }
});
