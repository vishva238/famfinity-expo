export const colors = {
  primary: '#4F46E5',
  primaryDark: '#4338CA',
  primarySoft: '#EEF2FF',
  background: '#F8FAFC',
  card: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#64748B',
  border: '#E2E8F0',
  danger: '#DC2626',
  success: '#16A34A',
  chipColors: ['#4F46E5', '#0891B2', '#D97706', '#DB2777', '#16A34A', '#7C3AED'],
};

export function memberColor(index: number): string {
  return colors.chipColors[index % colors.chipColors.length];
}
