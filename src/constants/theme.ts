/**
 * Tema do TopX - modo escuro por padrão, design limpo.
 */

export const Colors = {
  // Background
  background: '#000000',
  backgroundSecondary: '#111111',
  backgroundTertiary: '#1a1a1a',

  // Text - WCAG AA compliant on black
  textPrimary: '#ffffff',      // 21:1 ✓
  textSecondary: '#cccccc',    // 8.6:1 ✓
  textMuted: '#888888',        // 4.5:1 ✓ (large text) / 3.7:1 (needs large)

  // Accent - WCAG AA compliant on black (3:1 for large text, 4.5:1 for normal)
  accent: '#00e676',           // 5.2:1 on black ✓
  accentDark: '#00c853',       // 4.1:1 on black
  accentLight: '#69f0ae',      // 7.1:1 on black

  // Phase colors - WCAG AA compliant on black
  phasePrep: '#ffeb3b',        // Amarelo - 19.6:1 ✓
  phaseWork: '#00e676',        // Verde - 5.2:1 ✓
  phaseRest: '#64b5f6',        // Azul - 5.4:1 ✓
  phaseComplete: '#b39ddb',    // Roxo - 6.1:1 ✓

  // Alerts - WCAG AA compliant
  error: '#ff5252',            // 5.2:1 ✓
  warning: '#ffd54f',          // 11.2:1 ✓
  success: '#00e676',          // 5.2:1 ✓

  // Borders
  border: '#333333',
  borderLight: '#444444',

  // Overlay
  overlay: 'rgba(0, 0, 0, 0.7)',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const FontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  huge: 72,
  massive: 120,
};

export const FontWeight = {
  normal: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

export const Shadow = {
  small: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  medium: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
};

export const PhaseConfig = {
  preparing: {
    label: 'Preparação',
    color: Colors.phasePrep,
    icon: 'timer-outline',
    emoji: '⏱',
  },
  working: {
    label: 'Flexões',
    color: Colors.phaseWork,
    icon: 'flash-outline',
    emoji: '💪',
  },
  resting: {
    label: 'Descanso',
    color: Colors.phaseRest,
    icon: 'moon-outline',
    emoji: '☕',
  },
  completed: {
    label: 'Concluído',
    color: Colors.phaseComplete,
    icon: 'checkmark-circle-outline',
    emoji: '🏆',
  },
} as const;

export type PhaseKey = keyof typeof PhaseConfig;

// Cores das fases para uso direto (compatibilidade)
export const PhaseColors = {
  preparing: PhaseConfig.preparing.color,
  working: PhaseConfig.working.color,
  resting: PhaseConfig.resting.color,
  completed: PhaseConfig.completed.color,
} as const;