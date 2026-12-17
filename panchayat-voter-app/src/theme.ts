/** Blue & white theme — solid surfaces, black primary text. */
export const theme = {
  screenBg: "#E8F0FA",
  surface: "#FFFFFF",
  surfaceMuted: "#F3F7FC",
  accent: "#1565C0",
  accentDark: "#0D47A1",
  accentSoft: "#E3F2FD",
  accentOnHeader: "rgba(255, 255, 255, 0.18)",
  headerBg: "#0D47A1",
  border: "#CFD8E8",
  borderStrong: "#B0BFD4",
  text: "#000000",
  textMuted: "#424242",
  textOnAccent: "#FFFFFF",
  textSubheader: "rgba(255, 255, 255, 0.92)",
  danger: "#C62828",
  warn: "#E65100",
  radius: 14,
  radiusSm: 10,
  shadow: {
    shadowColor: "#1A237E",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
} as const;

export const surfaceCard = {
  backgroundColor: theme.surface,
  borderWidth: 1,
  borderColor: theme.border,
  ...theme.shadow,
} as const;

export const surfaceInput = {
  backgroundColor: theme.surfaceMuted,
  borderWidth: 1,
  borderColor: theme.border,
  borderRadius: theme.radiusSm,
} as const;

export const surfacePanel = {
  backgroundColor: theme.surface,
  borderWidth: 1,
  borderColor: theme.borderStrong,
  borderRadius: theme.radius,
  ...theme.shadow,
} as const;
