import { Platform, ViewStyle } from 'react-native';

export const COLORS = {
  primary: '#F9531E',
  primaryDark: '#D83F0E',
  primarySoft: '#FFF1EC',
  primaryBorder: '#FFD4C5',

  bg: '#F7F7F9',
  surface: '#FFFFFF',
  surfaceMuted: '#F3F4F6',

  text: '#18181B',
  textSecondary: '#52525B',
  textMuted: '#A1A1AA',

  border: '#E4E4E7',
  borderLight: '#F4F4F5',

  success: '#16A34A',
  successSoft: '#ECFDF5',
  successBorder: '#BBF7D0',

  info: '#2563EB',
  infoSoft: '#EFF6FF',
  infoBorder: '#BFDBFE',

  warning: '#D97706',
  warningSoft: '#FFFBEB',
  warningBorder: '#FDE68A',

  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  dangerBorder: '#FECACA',
};

export const CARD_SHADOW: ViewStyle = Platform.select({
  ios: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
  },
  android: {
    elevation: 3,
  },
  default: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
  },
}) as ViewStyle;

export const SOFT_SHADOW: ViewStyle = Platform.select({
  ios: {
    shadowColor: '#F9531E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
  },
  android: {
    elevation: 5,
  },
  default: {
    shadowColor: '#F9531E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
  },
}) as ViewStyle;
