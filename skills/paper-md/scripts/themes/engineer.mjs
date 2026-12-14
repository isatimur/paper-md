// Engineer: green pad paper, a boxed title block in monospace capitals.
export default {
  id: 'engineer',
  label: 'Engineer pad',
  mood: 'Pale green pad paper, deep green ink, a boxed title block in monospace capitals.',
  fonts: ['IBM+Plex+Mono:wght@400;600'],
  colors: { bg: '#f1f8ec', ink: '#1d3a2a', line: '#93c7a0', major: '#4e9d6c', accent: '#1f6f43', rule: '#1f6f43' },
  css: `
.theme-engineer{font-family:"IBM Plex Mono","SF Mono",Menlo,ui-monospace,monospace;color:#1d3a2a}
.theme-engineer .hdr{border:.4mm solid #1f6f43}
.theme-engineer .ttl{font-weight:600;font-size:10pt;text-transform:uppercase;letter-spacing:.08em;padding:0 2.5mm;border-bottom:.4mm solid #1f6f43;background:#e0f0d8}
.theme-engineer .flds{gap:0}
.theme-engineer .fld{padding:0 2.5mm;border-inline-end:.3mm solid #1f6f43}
.theme-engineer .fld:last-child{border-inline-end:0}
.theme-engineer .lab{font-weight:600;font-size:6.5pt;text-transform:uppercase;letter-spacing:.1em;color:#1f6f43}
.theme-engineer .ul{border-bottom:.2mm dotted #1f6f43}
.theme-engineer svg text{font-family:"IBM Plex Mono",ui-monospace,monospace;fill:#1f6f43;text-transform:uppercase}
`,
};
