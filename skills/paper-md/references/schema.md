# Paper JSON

One request is one JSON object. Only `kind` is required. The JSON Schema is in [../schema.json](../schema.json).

| Field | Type | Default | What it holds |
| --- | --- | --- | --- |
| `kind` | text | required | One of the kinds in [kinds.md](kinds.md). |
| `title` | text, 80 characters | none | A title in the header band. |
| `header` | list of text, up to 6, 30 characters each | none | Field labels such as `["Name", "Date"]`. Each gets a line to write on. Three per row. |
| `paper` | `a3` `a4` `a5` `a6` `letter` `legal` `tabloid` | `a4` | Sheet size. |
| `orientation` | `portrait` or `landscape` | `portrait` | |
| `pages` | whole number, 1 to 50 | 1 | Identical pages. |
| `margin` | number, 0 to 40 | 10 | Margin on all sides, in mm. |
| `color` | hex such as `#4a7fd0` | the theme's | Line colour. Overrides the theme. |
| `weight` | number, 0.03 to 1 | the kind's | Line weight in mm. |
| `spacing` | number, 0.8 to 40 | the kind's | The main pitch in mm. See [kinds.md](kinds.md). |
| `theme` | see [themes.md](themes.md) | `bluebook` | Line colours and header style. |
| `lang` | language tag | `en` | `ar`, `he`, `fa` and `ur` set the page right to left. |
| `nib` | number, 0.5 to 6 | 2 | Calligraphy only: the nib width in mm. |
| `xheight` | number, 3 to 8 | 5 | Calligraphy only: x-height in nib widths. |
| `angle` | number, 30 to 90 | 55 | Calligraphy only: the slant, in degrees from the baseline. |
| `clef` | `treble` or `none` | `treble` | Staff only. |
| `aspect` | `16:9` `4:3` `2.39:1` `1:1` | `16:9` | Storyboard only: the frame shape. |
| `labels` | object with `cues`, `notes`, `summary` | English | Cornell and planner: your own printed captions, 30 characters each. |
| `$schema` | URL | | Lets editors check the file. |

Any other field is an error. A kind-specific field on the wrong kind gives a warning and is ignored.

All text is escaped. HTML in a title or a label shows as text; it never runs.

## Example

```json
{
  "kind": "graph-5mm",
  "title": "Bracket sketch",
  "header": ["Name", "Project", "Sheet", "Date"],
  "paper": "a4",
  "pages": 1,
  "theme": "engineer"
}
```
