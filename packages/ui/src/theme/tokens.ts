export const colors = {
  primary: ['#4F46E5', '#2563EB', '#0EA5E9'],
  background: ['#F6F8FC', '#FFFFFF', '#111827'],
  text: ['#111827', '#6B7280', '#FFFFFF'],
  functional: {
    success: '#10B981',
    danger: '#EF4444',
    warning: '#F59E0B',
    accent: '#6366F1'
  }
} as const;

export const radius = {
  card: '16px',
  pill: '9999px',
  control: '10px'
} as const;

export const shadow = {
  card: '0 10px 30px -12px rgba(15, 23, 42, 0.18)',
  soft: '0 4px 14px rgba(15, 23, 42, 0.08)'
} as const;

export const typography = {
  heading: '28px',
  subheading: '18px',
  body: '14px'
} as const;
