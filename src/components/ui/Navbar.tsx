import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DesignRules } from '../../constants/theme';

type NavbarItem = {
  label: string;
  icon: string;
  path: '/Dashboard' | '/Devices' | '/Settings';
};

const items: NavbarItem[] = [
  { label: 'Dashboard', icon: 'D', path: '/Dashboard' },
  { label: 'Devices', icon: 'V', path: '/Devices' },
  { label: 'Settings', icon: 'S', path: '/Settings' },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {items.map((item) => {
        const active = pathname === item.path || (item.path === '/Devices' && pathname === '/DeviceDetails');

        return (
          <Pressable
            key={item.path}
            onPress={() => router.replace(item.path)}
            style={[styles.item, active && styles.itemActive]}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: active }}
          >
            <View style={[styles.icon, active && styles.iconActive]}>
              <Text style={[styles.iconText, active && styles.iconTextActive]}>{item.icon}</Text>
            </View>
            <Text style={[styles.label, active && styles.labelActive]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: DesignRules.spacing.compact,
    paddingTop: DesignRules.spacing.compact,
    paddingBottom: DesignRules.spacing.control,
    backgroundColor: DesignRules.colors.surface,
    borderTopWidth: DesignRules.borders.width,
    borderTopColor: DesignRules.colors.border,
  },
  item: {
    minWidth: 92,
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: DesignRules.spacing.control,
    paddingVertical: DesignRules.spacing.compact,
    borderRadius: DesignRules.radius.medium,
  },
  itemActive: {
    backgroundColor: DesignRules.colors.surfaceMuted,
    borderRadius: DesignRules.radius.pill,
  },
  icon: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: DesignRules.radius.small,
    backgroundColor: DesignRules.colors.surfaceMuted,
  },
  iconActive: {
    backgroundColor: DesignRules.colors.primary,
    borderRadius: DesignRules.radius.pill,
  },
  iconText: {
    color: DesignRules.colors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  iconTextActive: {
    color: DesignRules.colors.surface,
  },
  label: {
    color: DesignRules.colors.textMuted,
    fontSize: DesignRules.typography.caption,
    fontWeight: '700',
  },
  labelActive: {
    color: DesignRules.colors.primaryStrong,
  },
});