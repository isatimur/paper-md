# paper-md

[![CI](https://github.com/isatimur/paper-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/paper-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/paper-md)](https://github.com/isatimur/paper-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-17181b)](https://isatimur.github.io/paper-md/)

Ask for any ruled, grid or dotted paper, get it exact and ready to print.

![Five real sheets: graph, dots, music staff, calligraphy guides and ruled paper](site/shots/engineering-graph.jpg)

paper-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/paper-md/

## What it does

- Draws 16 kinds of paper: wide, college and narrow lined; graph in mm, 5 mm, inch and quarter inch; dot grid; isometric; hex; music staff; guitar tab; calligraphy guides; Cornell notes; storyboard; weekly planner.
- Draws in millimetres. A 5 mm square prints as 5 mm. `npm run print-check` measures the real geometry in Chromium.
- Sets the paper size (A3 to A6, US Letter, Legal, Tabloid), orientation, page count, margins, line colour, line weight and header fields.
- Ships five themes: line colours and header styles, each with its own type.
- Escapes all user text, and sets right-to-left pages for Arabic, Hebrew, Persian and Urdu.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/paper-md
/plugin install paper-md@paper-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/paper-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/paper-md render paper.json --out paper.html
```

## Ask your agent

> I need A4 calligraphy guides at 55 degrees for a 2 mm nib, and a music staff pad for the band.

The skill will:

1. Ask for the details it does not have yet.
2. Write a small JSON file.
3. Validate it and fix every problem it finds.
4. Show page one in three themes, so you can pick one.
5. Render the pages and open them for you to print.

## The JSON

```json
{
  "kind": "calligraphy",
  "title": "Italic hand practice",
  "header": ["Name", "Nib", "Date"],
  "paper": "a4",
  "angle": 55,
  "nib": 2,
  "xheight": 5,
  "theme": "bluebook"
}
```

Only `kind` is required. The fields are in [skills/paper-md/references/schema.md](skills/paper-md/references/schema.md), and the kinds in [kinds.md](skills/paper-md/references/kinds.md).

## Commands

```bash
npx github:isatimur/paper-md validate paper.json
npx github:isatimur/paper-md render paper.json --theme legal --paper letter --out paper.html
npx github:isatimur/paper-md preview paper.json
npx github:isatimur/paper-md kinds
npx github:isatimur/paper-md themes
npx github:isatimur/paper-md pdf paper.html
```

## Themes

| Theme | Look |
| --- | --- |
| `bluebook` | Pale blue rules, coral labels, a round friendly sans. |
| `engineer` | Green pad paper, a boxed monospace title block. |
| `graphite` | Pencil-grey rules, an italic serif header. |
| `rosewood` | Rose rules, a plum display serif. |
| `legal` | Yellow pad, blue rules, a red margin, a handwritten header. |

## Develop

```bash
npm install
npm test
npm run check
npm run print-check   # needs Playwright
npm run site          # rebuild the site shots from real output
```

## Licence

MIT. See [LICENSE](LICENSE).
