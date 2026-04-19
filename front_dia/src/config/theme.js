// Theme configuration based on provided color scheme
export const COLORS = {
  primary: '#ee2624',      // Red - Primary brand color
  secondary: '#faed35',    // Yellow - Secondary accent
  dark: '#303030',         // Dark gray - Text and backgrounds
  light: '#d9d9d9',        // Light gray - Borders and subtle elements
  white: '#ffffff',        // White - Backgrounds and text
  error: '#ee2624',        // Using primary red for errors
  success: '#4CAF50',      // Green for success messages
  background: '#f8f9fa',   // Page backgrounds (off-white)
  card: '#ffffff',         // Card surfaces
  border: '#e9ecef',       // Subtle borders
  text: {
    primary: '#303030',
    secondary: '#666666',
    light: '#666666',      // WCAG AA contrast on white (was #999999)
    white: '#ffffff',
  },
};

export const HIGH_CONTRAST_COLORS = {
  primary: '#cc0000',
  secondary: '#c5b800',
  dark: '#000000',
  light: '#767676',
  white: '#ffffff',
  error: '#cc0000',
  success: '#006600',
  background: '#ffffff',
  card: '#ffffff',
  border: '#767676',
  text: {
    primary: '#000000',
    secondary: '#333333',
    light: '#555555',
    white: '#ffffff',
  },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

const BASE_FONT_SIZES = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 24,
  xxl: 32,
};

export const FONTS = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
  sizes: { ...BASE_FONT_SIZES },
};

/**
 * Returns a FONTS.sizes object scaled by the given multiplier.
 * Usage: const scaled = getScaledFonts(1.2); // large
 */
export const getScaledFonts = (scale = 1) => {
  const scaled = {};
  for (const key of Object.keys(BASE_FONT_SIZES)) {
    scaled[key] = Math.round(BASE_FONT_SIZES[key] * scale);
  }
  return scaled;
};

export const BORDER_RADIUS = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
};

export const SHADOWS = {
  small: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
};

export default {
  COLORS,
  HIGH_CONTRAST_COLORS,
  FONTS,
  SPACING,
  BORDER_RADIUS,
  SHADOWS,
  getScaledFonts,
};

