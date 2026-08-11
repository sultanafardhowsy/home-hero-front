import { Tabs } from 'expo-router';

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: '#2563eb' }}>
      <Tabs.Screen 
        name="dashboard" 
        options={{
          title: 'Dashboard',
          tabBarIcon: () => null, // Placeholder for icon
        }}
      />
      <Tabs.Screen 
        name="services" 
        options={{
          title: 'Services',
          tabBarIcon: () => null, // Placeholder for icon
        }}
      />
    </Tabs>
  );
}
