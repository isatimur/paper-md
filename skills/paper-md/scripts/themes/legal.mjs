// Legal: a yellow pad, blue rules, a red margin, a handwritten header.
export default {
  id: 'legal',
  label: 'Legal pad',
  mood: 'Yellow pad paper, blue rules, a double red margin and a handwritten header.',
  fonts: ['Kalam:wght@400;700'],
  marginRule: true,
  colors: { bg: '#fff6bd', ink: '#1b2b4b', line: '#7fa3d9', major: '#4f7cc2', accent: '#c93c32', rule: '#d9473d' },
  css: `
.theme-legal{font-family:"Kalam","Segoe Print","Bradley Hand",cursive;color:#1b2b4b}
.theme-legal .ttl{font-weight:700;font-size:15pt;color:#1b2b4b}
.theme-legal .lab{font-weight:700;font-size:9pt;color:#c93c32}
.theme-legal .ul{border-bottom:.3mm solid #4f7cc2}
.theme-legal svg text{font-family:"Kalam","Segoe Print",cursive;font-weight:700;fill:#c93c32}
`,
};
