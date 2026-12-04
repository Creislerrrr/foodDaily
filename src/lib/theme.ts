import { useColorScheme } from 'react-native';

const light = {
  bg: '#F6F4EF',
  card: '#FFFFFF',
  cardAlt: '#F0EDE6',
  ink: '#1E2522',
  sub: '#6B736F',
  faint: '#A3A9A5',
  line: '#E6E2DA',
  primary: '#2E8B62',
  primarySoft: '#DDF0E6',
  onPrimary: '#FFFFFF',
  kcal: '#F0764F',
  protein: '#4F7FE8',
  carbs: '#E9A93A',
  fat: '#D9638F',
  fiber: '#4FA77B',
  danger: '#D9534F',
  track: '#ECE8E0',
  shadow: 'rgba(30, 37, 34, 0.08)',
};

const dark: typeof light = {
  bg: '#121614',
  card: '#1B201D',
  cardAlt: '#232925',
  ink: '#EEF1EF',
  sub: '#9AA39E',
  faint: '#67706B',
  line: '#2B322E',
  primary: '#4CC08A',
  primarySoft: '#1F3A2D',
  onPrimary: '#0E1411',
  kcal: '#FF8B66',
  protein: '#7BA0FF',
  carbs: '#F4BE5B',
  fat: '#F07FA9',
  fiber: '#6CCB98',
  danger: '#FF6B66',
  track: '#2A302C',
  shadow: 'rgba(0, 0, 0, 0.3)',
};

export type Palette = typeof light;

export function useTheme(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}

export const radius = { sm: 10, md: 16, lg: 24, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
