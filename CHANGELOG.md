# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-14

First release.

### Added

- Agent skill `paper-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing details, writes a JSON file, validates it, shows theme previews and renders the pages.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `pdf`, `kinds` and `themes`.
- 16 paper kinds drawn in millimetres: lined, graph, dots, isometric, hex, music staff, guitar tab, calligraphy guides, Cornell notes, storyboard and weekly planner.
- Paper sizes A3 to A6, US Letter, Legal and Tabloid; portrait or landscape; up to 50 pages; margins, line colour, line weight and header fields.
- Five themes: `bluebook`, `engineer`, `graphite`, `rosewood` and `legal`.
- Right-to-left pages for Arabic, Hebrew, Persian and Urdu. All user text is escaped.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/paper-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/paper-md/releases/tag/v0.1.0
