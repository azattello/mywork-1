// Дизайн-токены приложения. Источник истины для цветов, отступов и радиусов.
// Правила использования описаны в DESIGN_AGENT.md.

export const colors = {
  brand: '#EC1B23',        // основной акцент (кнопки, активные состояния)
  brandDark: '#B23439',    // нажатие / hover на акценте
  brandSoft: '#FFF5F5',    // фон подсветки под акцентом

  text: '#111827',         // основной текст
  textSecondary: '#6B7280',// вторичный текст, подписи
  textMuted: '#999696',    // неактивные элементы, плейсхолдеры

  background: '#FFFFFF',   // фон экранов
  surface: '#F5F6FA',      // карточки и блоки на фоне
  border: '#E5E7EB',       // разделители и рамки

  success: '#4CAF50',
  warning: '#FF9800',
  danger: '#F44336',
  info: '#2196F3',
  star: '#FFC107',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
};

// Минимальная область касания по гайдлайнам iOS/Android.
export const touchTarget = 44;

// Единый размер иконок: 16 (мелкие), 20 (в строках), 24 (в шапках и кнопках).
export const iconSize = {
  sm: 16,
  md: 20,
  lg: 24,
};

export default { colors, spacing, radius, touchTarget, iconSize };
