// Rosewood: rose rules, a plum display serif, a thick rose band under the header.
export default {
  id: 'rosewood',
  label: 'Rosewood',
  mood: 'Rose rules, a plum display serif and a thick rose band. Stationery for letters and plans.',
  fonts: ['DM+Serif+Display', 'DM+Sans:wght@500;700'],
  colors: { bg: '#fffafb', ink: '#3b1728', line: '#e6adc0', major: '#cc7592', accent: '#7c2447', rule: '#cc7592' },
  css: `
.theme-rosewood{font-family:"DM Sans","Helvetica Neue",Arial,sans-serif;color:#3b1728}
.theme-rosewood .hdr{border-bottom:1.1mm solid #e6adc0;padding-bottom:1mm}
.theme-rosewood .ttl{font-family:"DM Serif Display","Playfair Display",Georgia,serif;font-weight:400;font-size:17pt;color:#7c2447}
.theme-rosewood .lab{font-weight:700;font-size:6.5pt;text-transform:uppercase;letter-spacing:.14em;color:#7c2447}
.theme-rosewood .ul{border-bottom:.25mm solid #cc7592}
.theme-rosewood svg text{font-family:"DM Sans",Arial,sans-serif;font-weight:700;letter-spacing:.1em;fill:#7c2447}
`,
};
