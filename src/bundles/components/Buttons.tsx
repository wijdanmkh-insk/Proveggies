import { Pressable, StyleSheet, Text } from 'react-native';
import { theme } from '../constants/theme';

type ButtonsProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

export default function Buttons({ label, onPress, disabled = false }: ButtonsProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    borderRadius: 100,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  pressed: { opacity: 0.78 },
  disabled: {
    backgroundColor: theme.colors.ninth,
  },
  label: {
    color: theme.colors.white,
    fontFamily: theme.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});
