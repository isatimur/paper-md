# Kinds

List them with `node "ENGINE" kinds`. The main pitch is the default for `spacing`, in millimetres. The grid snaps to whole multiples of the pitch and centres inside the margins.

| `kind` | Pitch | What it draws |
| --- | --- | --- |
| `lined-wide` | 8.7 mm | Wide ruled lines (3/8 inch). |
| `lined-college` | 7.1 mm | College ruled lines (9/32 inch). |
| `lined-narrow` | 6.35 mm | Narrow ruled lines (1/4 inch). |
| `graph-mm` | 1 mm | Millimetre squares. Bolder lines every 5 mm, bolder still every 10 mm. |
| `graph-5mm` | 5 mm | 5 mm squares. A bolder line every 10 mm. |
| `graph-inch` | 2.54 mm | Tenths of an inch. Bolder lines every half inch and every inch. |
| `graph-quarter` | 6.35 mm | 1/4 inch squares. A bolder line every inch. |
| `dots` | 5 mm | A dot every 5 mm. |
| `isometric` | 5 mm | Triangles. The pitch is the side. Lines at 30, 90 and 150 degrees. |
| `hex` | 6 mm | Hexagons, pointy side up. The pitch is the side. |
| `staff` | 1.75 mm | Five-line staves. The pitch is the space between lines: a 7 mm staff, twelve staves on A4. A treble clef starts each staff; set `"clef": "none"` to leave it off. |
| `tab` | 2.4 mm | Six-line guitar tab staves with TAB at the left. The pitch is the string spacing. |
| `calligraphy` | nib 2 mm | Slant lines at `angle` (default 55 degrees from the baseline) and rows made of an ascender, an x-height of `xheight` nib widths (default 5) and a descender. Set `nib` for the nib width. |
| `cornell` | 7.1 mm | A cue column (30%), a notes column and a summary box. `labels` renames the three captions. |
| `storyboard` | 6.5 mm | Frames in `aspect` (16:9, 4:3, 2.39:1, 1:1), numbered, each with three caption lines. Two columns in portrait, three in landscape. |
| `planner` | 7 mm | Seven day boxes and a notes box. Day names follow `lang`. Landscape gives four columns. |

## Choose a kind

- "Notebook", "school paper", "lined": a `lined-*` kind. US school: `lined-college`. Younger children: `lined-wide`.
- "Graph paper", "engineering paper", "squared": `graph-5mm` (metric) or `graph-quarter` (US). Plotting: `graph-mm`.
- "Bullet journal", "dot paper": `dots`.
- "Manuscript", "sheet music", "composing": `staff`. Guitar: `tab`.
- "Lettering", "italic", "copperplate": `calligraphy`. Copperplate is about 55 degrees, Italic 45, Spencerian 52.
