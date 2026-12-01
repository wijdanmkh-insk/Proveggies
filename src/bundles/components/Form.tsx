import { ReactNode, useEffect, useRef } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
} from 'react-native';
import { theme } from '../constants/theme';

type FormProps = {
  children: ReactNode;
  warning?: string;
};

export default function Form({ children, warning }: FormProps) {
  const shakeAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (warning) {
      shakeAnimation.setValue(0);

      Animated.sequence([
        Animated.timing(shakeAnimation, {
          toValue: 10,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnimation, {
          toValue: -10,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnimation, {
          toValue: 8,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnimation, {
          toValue: -8,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnimation, {
          toValue: 0,
          duration: 50,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [warning, shakeAnimation]);

  return (
    <Animated.View
      style={[
        styles.form,
        warning && styles.formError,
        {
          transform: [{ translateX: shakeAnimation }]
        },
      ]}
    >
      {children}
      {warning ? (
        <Text style={styles.warning}>{warning}</Text>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  form: {
    backgroundColor: theme.colors.white,
    borderColor: theme.colors.white,
    borderRadius: theme.radius,
    borderWidth: 2,
    gap: 12,
    padding: theme.spacing.lg,
  },
  formError: {
    borderColor: theme.colors.fifth,
  },
  warning: {
    color: theme.colors.fifth,
    fontFamily: theme.fontFamily,
    fontSize: 12,
    lineHeight: 18,
  },
});
