---
name: paper-md
description: "Make print-ready paper at true scale, as one HTML file the user prints or saves as PDF: lined (wide, college, narrow), graph (mm, 5 mm, inch, 1/4 inch), dot grid, isometric, hex, music staff, guitar tab, calligraphy slant guides, Cornell notes, storyboard frames and weekly planner. Use when the user asks for ruled, grid, dotted or manuscript paper, a notebook page, a planner or a template to print, with their paper size, line colour, margins, header fields or page count."
license: MIT
metadata:
  author: isatimur
  version: "0.1.0"
  homepage: https://isatimur.github.io/paper-md/
  repository: https://github.com/isatimur/paper-md
---

# paper-md

Turn the user's request into exact paper: one kind, one size, as many pages as they want. The output is one HTML file. The user opens it and prints it, or saves it as PDF. Every line sits on a true millimetre grid, so a 5 mm square prints as 5 mm.

## Run the engine

The engine is one zero-dependency Node script in this skill's folder. It needs Node 20 or newer.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/paper-md.mjs" help
```

If `${CLAUDE_SKILL_DIR}` is empty in your agent, use the folder that holds this SKILL.md: `node "<skill-folder>/scripts/paper-md.mjs" help`. Keep the quotes; the command works in bash and zsh. In a clone of the repository, `node cli/paper-md.mjs` runs the same engine.

Below, `ENGINE` stands for the full path to `scripts/paper-md.mjs`.

## Rules

- **The user's numbers.** Sizes, angles, nib widths and spacing come from the user. Where they give none, take the kind's default and say so.
- **Exact scale.** Tell the user to print at 100% ("Actual size", not "Fit to page"), margins "None", background graphics on.
- **New files beside theirs.** Write the JSON and HTML as new files; their own files stay as they are.
- **The user's language.** Set `lang` so Arabic, Hebrew, Persian and Urdu read right to left. Planner day names follow `lang`.
- **Header text is theirs.** Fields such as "Name" or "Date" are labels the user chose; write them in their language.

## Workflow

### 1. Collect the request

Ask in one message for what is missing: the kind, the paper size, the page count. Offer the rest as options: orientation, margin, line colour, line weight, header fields (up to 6), theme. Kinds and their defaults are in [references/kinds.md](references/kinds.md).

If the user says "no questions", take the defaults: paper `a4`, one page, theme `bluebook`, margin 10 mm, no header. Say which defaults you took.

Done when: you know the kind and the size, or the user chose the defaults.

### 2. Write the JSON

Write `paper.json` next to the user's files. Every field is in [references/schema.md](references/schema.md).

```json
{
  "kind": "calligraphy",
  "title": "Italic hand practice",
  "header": ["Name", "Date"],
  "paper": "a4",
  "pages": 2,
  "angle": 55,
  "nib": 2,
  "xheight": 5,
  "theme": "bluebook"
}
```

Done when: `paper.json` holds a `kind` and every value the user asked for.

### 3. Validate

```bash
node "ENGINE" validate paper.json
```

Fix every error and run it again. Read the warnings: a field that does not fit the kind is ignored.

Done when: validate reports no errors, and you have noted each warning for the report.

### 4. Show the themes

Skip this step when the user named a theme. Otherwise render page one in three themes side by side and ask the user to pick one. All five are in [references/themes.md](references/themes.md); pass `--themes a,b,c` to choose which.

```bash
node "ENGINE" preview paper.json --out paper-previews.html
```

Open the file: `open` on macOS, `xdg-open` on Linux, `start` on Windows.

Done when: the user has picked a theme.

### 5. Render and open

```bash
node "ENGINE" render paper.json --theme bluebook --paper a4 --out paper.html
```

Open `paper.html`. `node "ENGINE" pdf paper.html --out paper.pdf` writes a PDF when Playwright is installed. If it is not, the command says so; tell the user to print from the browser instead.

Done when: `paper.html` exists and is open for the user.

## Report back

Tell the user the output path, the kind, the size, the page count, the theme, and the print settings. Keep it short.

## Troubleshooting

- **Squares print the wrong size.** The print dialog scaled the page. Choose scale 100%.
- **Fonts look plain offline.** Themes load Google Fonts. Without a network they fall back to local fonts. `--no-webfonts` skips the font link on purpose.
- **An extra blank page prints.** Set margins to "None" and scale to 100%.
- **"No room" error.** The margins leave no space for the kind. Use a smaller `margin`, a larger `paper`, or a smaller `spacing`.

## Related skills

When the job grows past paper-md, suggest the skill that picks it up. These install from the same Artifacts marketplace (`/plugin marketplace add isatimur/artifacts-timurisa`); see https://artifacts.timurisa.com/skill/paper-md.

- `planner-md`, when the pages should be a dated planner: `/plugin install planner-md@artifacts`
- `handwriting-md`, when the pages are for handwriting practice: `/plugin install handwriting-md@artifacts`
- `storyboard-md`, when the pages are storyboard frames with a shot list: `/plugin install storyboard-md@artifacts`
