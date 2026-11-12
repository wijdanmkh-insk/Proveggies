/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

// Edit these values to tune the visual system used by the app pages.
export const DesignRules = {
  colors: {
    background: '#F3F8F1',
    surface: '#FFFFFF',
    surfaceMuted: '#E8F0E5',
    primary: '#286C43',
    primaryStrong: '#164A2B',
    accent: '#D9A441',
    text: '#173222',
    textMuted: '#66806E',
    border: '#C8D9C6',
    danger: '#B74343',
    success: '#43865A',
  },
  radius: {
    small: 8,
    medium: 16,
    large: 24,
    pill: 999,
  },
  spacing: {
    page: 20,
    section: 24,
    card: 16,
    control: 12,
    compact: 8,
  },
  borders: {
    width: 1,
    strongWidth: 2,
  },
  typography: {
    title: 28,
    heading: 20,
    body: 15,
    caption: 12,
  },
} as const;
