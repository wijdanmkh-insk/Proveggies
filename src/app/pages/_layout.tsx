import { Tabs } from 'expo-router';
import { View } from 'react-native';
import Navbar from '../../bundles/components/Navbar';

export default function PagesLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state }) => {
        const routeName = state.routes[state.index].name;
        const active = routeName === 'dashboard'
          ? 'dashboard'
          : routeName === 'settings'
            ? 'settings'
            : 'devices';

        return (
          <View style={{ paddingBottom: 10, paddingHorizontal: 20 }}>
            <Navbar active={active} />
          </View>
        );
      }}
    >
      <Tabs.Screen name="dashboard" />
      <Tabs.Screen name="devices" />
      <Tabs.Screen name="settings" />
      <Tabs.Screen name="add-device" options={{ href: null }} />
    </Tabs>
  );
}