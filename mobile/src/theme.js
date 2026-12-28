// Design tokens: change the look of the whole app here.
export const palettes = {
  light: {
    background: '#F4F2EC', card: '#FFFEFA', fill: '#ECEAE2', separator: '#DEDBD2',
    text: '#1C1C1E', secondary: '#5C5C63', accent: '#4A6B55', onAccent: '#FFFFFF',
    blue: '#4C6887', lavender: '#73639A', danger: '#A3453C',
  },
  dark: {
    background: '#10110F', card: '#1C1E1B', fill: '#2A2D28', separator: '#353832',
    text: '#F2F1EC', secondary: '#ADADA6', accent: '#9DC2A8', onAccent: '#10110F',
    blue: '#9DB9D8', lavender: '#BCAEE0', danger: '#F0988E',
  },
};
export const spacing = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 };
export const radius = { s: 10, m: 16, l: 22, pill: 999 };
// iOS text styles. The system font is San Francisco on iPhone.
export const type = {
  largeTitle: { fontSize: 34, fontWeight: '700', letterSpacing: 0.35 },
  title: { fontSize: 22, fontWeight: '700' },
  headline: { fontSize: 17, fontWeight: '600' },
  body: { fontSize: 17 },
  subhead: { fontSize: 15 },
  footnote: { fontSize: 13 },
};
export const habitColors = ['#6E9078', '#6D87A8', '#8E7FB0', '#B08A5E', '#A9776F', '#5F8F94'];
export const habitIcons = ['walk', 'barbell', 'water', 'nutrition', 'bed', 'moon', 'book', 'school', 'leaf', 'heart', 'body', 'star'];
