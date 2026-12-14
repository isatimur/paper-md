// Graphite: pencil-grey rules, a literary serif header with a double rule.
export default {
  id: 'graphite',
  label: 'Graphite',
  mood: 'Pencil-grey rules, ink-black type, an old-style serif header under a double rule.',
  fonts: ['Libre+Caslon+Text:ital,wght@0,400;0,700;1,400'],
  colors: { bg: '#fbfaf7', ink: '#1c1c1c', line: '#c3c1bb', major: '#8e8c86', accent: '#2b2b2b', rule: '#8e8c86' },
  css: `
.theme-graphite{font-family:"Libre Caslon Text","Iowan Old Style",Georgia,serif;color:#1c1c1c}
.theme-graphite .hdr{border-bottom:.9mm double #2b2b2b;padding-bottom:1.5mm}
.theme-graphite .ttl{font-weight:700;font-size:15pt;font-style:italic;letter-spacing:.005em}
.theme-graphite .lab{font-style:italic;font-size:8.5pt;color:#2b2b2b}
.theme-graphite .ul{border-bottom:.25mm dotted #2b2b2b}
.theme-graphite svg text{font-family:"Libre Caslon Text",Georgia,serif;font-style:italic;fill:#2b2b2b}
`,
};
