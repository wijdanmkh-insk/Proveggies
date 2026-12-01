export const theme = {
  colors: {
    background: '#cbf5ff',
    primary: '#386641',
    secondary: '#6a994e',
    tertiary: '#a7c957',
    fourth: '#ffffff',
    fifth: '#bc4749',
    sixth: '#e9edc9',
    seventh: '#ffffff',
    eighth: '#1f3324',
    ninth: '#607267',
    white: '#ffffff'
  },
  night:{
    primary: '#30343f',
    secondary: '#fafaff',
    tertiary: '#e4d9ff',
    fourth: '#273469',
    fifth: '#1e2749',
    sixth: '#13371D'
  },
  indicator:{
    error: '#bc4749',
    success: '#4fd700',
    warning: '#e7ff60',
  },
  fontFamily: 'Lato',
  radius: 8,
  radiusnavbar: 32,
  radiusLg: 25,
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
  },
  text:{
    label: 20,
    sub: 12,
    note: 10,
    value: 28
  }
} as const;

export type Theme = typeof theme;
