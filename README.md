# WC 2026 Bracket — Obsidian

A lightweight **FIFA World Cup 2026** bracket for [Obsidian](https://obsidian.md). Type scores in one markdown file; group tables, third-place logic, and the full knockout tree update automatically.

No app, no spreadsheet formulas — just markdown tables + [Dataview](https://github.com/blacksmithgu/obsidian-dataview).

## Features

- 12 groups × 4 teams, 48-team format
- Auto standings (points, GD, GF, mini-league tiebreakers)
- Best 8 third-place teams → Round of 32 assignment
- Full knockout tree with dual labels (FIFA + fractional):

  | Stage | Matches | Also known as |
  |-------|--------:|---------------|
  | Round of 32 | 16 | 1/16 finals |
  | Round of 16 | 8 | **1/8 finals** |
  | Quarter-finals | 4 | 1/4 finals |
  | Semi-finals | 2 | 1/2 finals |
  | Final | 1 | — |

- Knockout bracket resolves winners through the final
- Penalty shootouts: `1:1 (home)` or `1:1 (away)`
- Optional comparison view against real match results
- Everything lives in plain `.md` — easy to sync, diff, and share

## Requirements

- [Obsidian](https://obsidian.md) (desktop or mobile)
- Community plugin **[Dataview](https://github.com/blacksmithgu/obsidian-dataview)** with **JavaScript queries** enabled

## Install

### 1. Get the files

```bash
git clone https://github.com/aeshef/wc2026-obsidian-bracket.git
```

Or download and unzip the repo.

### 2. Copy into your vault

Put the **entire folder** somewhere inside your Obsidian vault, e.g.:

```
YourVault/
  Football/
    wc2026-obsidian-bracket/
      Bracket.md
      Comparison.md
      Scores.md
      actual-results.example.json
      scripts/
      wc2026-engine.js
      wc2026-structure.json
```

The markdown/JSON files must stay in the **same folder**. The optional fetch script stays in `scripts/`.

### 3. Enable Dataview

1. Obsidian → **Settings** → **Community plugins** → turn on **Community plugins**
2. **Browse** → search **Dataview** → Install → **Enable**
3. Dataview settings → enable **Enable JavaScript Queries**

### 4. Open and predict

1. Open **`Scores.md`** — enter scores in the tables (`2:1`, `2-1`, or `—` for TBD)
2. Open **`Bracket.md`** — live standings, third-place ranking, knockout tree, champion

After editing scores, save the file (or switch notes) to refresh the Dataview blocks.

## Usage tips

| What | How |
|------|-----|
| Group match | Edit the **Score** column in `Scores.md` |
| Knockout match | Scroll to **Upcoming pairings** in `Scores.md` to see team names, then fill the knockout tables below |
| Draw in knockout | `1:1 (home)` or `1:1 (away)` |
| Full bracket view | Open `Bracket.md` |
| Compare with real results | Generate `actual-results.json`, then open `Comparison.md` |

## Compare predictions with real results

`Comparison.md` compares predictions with `actual-results.json`:

- 🟩 exact score
- 🟨 correct outcome
- 🟥 wrong outcome
- ⬜ no prediction

### Fetch from football-data.org

Get a free token from [football-data.org](https://www.football-data.org/client/register), then:

```bash
export FOOTBALL_DATA_TOKEN="your_token"
python3 scripts/fetch_actual_scores.py
```

Tokens are read from environment variables only. Do not put them in notes.

### Manual results

```bash
cp actual-results.example.json actual-results.manual.json
# edit actual-results.manual.json
python3 scripts/fetch_actual_scores.py --provider manual
```

`actual-results.json`, `actual-results.manual.json`, and `.env` are ignored by git.

## File overview

| File | Purpose |
|------|---------|
| `Scores.md` | **Input** — all scores + auto-generated knockout pairings |
| `Bracket.md` | **Output** — group tables, third-place list, full bracket |
| `Comparison.md` | **Optional output** — score predictions against actual results |
| `actual-results.example.json` | Manual results template |
| `scripts/fetch_actual_scores.py` | Optional local fetcher for actual scores |
| `wc2026-structure.json` | Teams, groups, knockout tree, third-place slot mapping |
| `wc2026-engine.js` | Bracket logic (loaded by DataviewJS) |

## Multiple predictions

Duplicate the folder (e.g. `wc2026-friend-a/`, `wc2026-friend-b/`). Each copy is independent.

## License

MIT — use, fork, share predictions with friends.
