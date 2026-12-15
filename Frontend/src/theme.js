import { StyleSheet } from 'react-native';

const palettes = {
  light: {
  canvas: '#F5F8FC',
  paper: '#FFFFFF',
  ink: '#172B4D',
  muted: '#66758A',
  line: '#E2EAF3',
  forest: '#174A8B',
  forestDeep: '#0B2E59',
  mint: '#EAF3FF',
  lime: '#FF9B24',
  coral: '#F27A21',
  amber: '#FFB547',
  blue: '#2F80ED',
  accentSurface: '#FFF0E4',
  accentSurfaceLight: '#FFF8F1',
  warmSurface: '#FFF2E5',
  warmSurfaceLight: '#FFF9F2',
  warmSurfaceBorder: '#FCE1C6',
  onPrimaryMuted: '#DCE9F9',
  noticeSurface: '#FFF3D8',
  noticeText: '#876123',
  dangerSurface: '#F9E5DF',
  danger: '#A54C39',
  error: '#B4533E',
  ratingSurface: '#FFF6DF',
  },
  dark: {
    canvas: '#0C1726',
    paper: '#142338',
    ink: '#F3F7FC',
    muted: '#A2B1C5',
    line: '#293B52',
    forest: '#2866A8',
    forestDeep: '#0B2E59',
    mint: '#1D3653',
    lime: '#FFAB3D',
    coral: '#FF8A32',
    amber: '#FFC166',
    blue: '#6FAAF5',
    accentSurface: '#392A1D',
    accentSurfaceLight: '#30261D',
    warmSurface: '#33291F',
    warmSurfaceLight: '#30261D',
    warmSurfaceBorder: '#65472C',
    onPrimaryMuted: '#DCE9F9',
    noticeSurface: '#3A3020',
    noticeText: '#FFCF7B',
    dangerSurface: '#3B2526',
    danger: '#FF9A84',
    error: '#FF9A84',
    ratingSurface: '#3A3020',
  },
};

let activePalette = palettes.light;

export const colors = new Proxy({}, {
  get: (_, key) => activePalette[key],
});

export function setColorMode(mode) {
  activePalette = palettes[mode] || palettes.light;
}

export function createThemedStyles(factory) {
  let cachedPalette;
  let cachedStyles;

  return new Proxy({}, {
    get: (_, key) => {
      if (cachedPalette !== activePalette) {
        cachedStyles = StyleSheet.create(factory());
        cachedPalette = activePalette;
      }
      return cachedStyles[key];
    },
  });
}

export const space = { xs: 6, sm: 10, md: 16, lg: 22, xl: 30, xxl: 40 };