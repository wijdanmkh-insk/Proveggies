import { router } from 'expo-router';
import { Cpu, LayoutGrid, Settings } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../constants/theme';

type NavbarProps = {
  active: 'dashboard' | 'devices' | 'settings';
};

const iconMap = {
  dashboard: LayoutGrid,
  devices: Cpu,
  settings: Settings,
};

export default function Navbar({ active }: NavbarProps) {
  const items = ['dashboard', 'devices', 'settings'] as const;

  return (
    <View style={styles.navbar}>
      {items.map((item) => (
        <Pressable
          key={item}
          onPress={() => {
            if (item === 'dashboard') router.navigate('/pages/dashboard');
            if (item === 'devices') router.navigate('/pages/devices');
            if (item === 'settings') router.navigate('/pages/settings');
          }}
          style={styles.item}
        >
          {(() => {
            const Icon = iconMap[item];
            const color = active === item ? theme.colors.tertiary : theme.colors.fourth;

            return <Icon color={color} size={20} strokeWidth={2} />;
          })()}
          <Text style={[styles.label, active === item && styles.activeLabel]}>
            {item}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  navbar: {
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    paddingVertical: 12,
    borderRadius: theme.radiusnavbar,
  },
  item: { alignItems: 'center', gap: 4, minWidth: 72 },
  label: {
    color: theme.colors.fourth,
    fontFamily: theme.fontFamily,
    fontSize: 8,
    textTransform: 'capitalize',
  },
  activeLabel: { color: theme.colors.tertiary, fontWeight: '700' },
});
