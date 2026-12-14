// Bluebook: pale blue rules, a coral header. Friendly geometric sans, lowercase labels.
export default {
  id: 'bluebook',
  label: 'Bluebook',
  mood: 'Pale blue rules, coral labels, a round friendly sans. Clean exercise-book paper.',
  fonts: ['Plus+Jakarta+Sans:wght@500;700;800'],
  colors: { bg: '#fdfeff', ink: '#2a3042', line: '#9dbbe6', major: '#6f9ad6', accent: '#e8574f', rule: '#e8574f' },
  css: `
.theme-bluebook{font-family:"Plus Jakarta Sans","Avenir Next","Segoe UI",system-ui,sans-serif;color:#2a3042}
.theme-bluebook .ttl{font-weight:800;font-size:15pt;letter-spacing:-.01em;color:#e8574f;text-transform:lowercase}
.theme-bluebook .lab{font-weight:700;font-size:7.5pt;color:#e8574f;text-transform:lowercase;letter-spacing:.02em}
.theme-bluebook .ul{border-bottom:.3mm solid #9dbbe6}
.theme-bluebook svg text{font-family:"Plus Jakarta Sans","Segoe UI",system-ui,sans-serif;fill:#e8574f}
`,
};
