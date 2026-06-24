---
title: WC 2026 Prediction Comparison
tags:
  - football
  - prediction
  - wc2026
---

# WC 2026 — prediction comparison

> [!tip] Fetch real scores
> ```bash
> export FOOTBALL_DATA_TOKEN="your_token"
> python3 scripts/fetch_actual_scores.py
> ```
>
> Or use manual results:
> ```bash
> cp actual-results.example.json actual-results.manual.json
> # edit actual-results.manual.json
> python3 scripts/fetch_actual_scores.py --provider manual
> ```

```dataviewjs
const BASE = dv.current().file.folder;

// Add more copied prediction folders here, for example:
// { key: "friend", label: "Friend", file: `${BASE}/friend/Scores.md` },
const PLAYERS = [
  { key: "default", label: "Prediction", file: `${BASE}/Scores.md` },
];

async function loadText(path) {
  const raw = await dv.io.load(path);
  if (raw == null || raw === "") throw new Error(`File not found: ${path}`);
  return raw;
}

function asScore(raw) {
  if (!raw) return null;
  if (Array.isArray(raw)) return { home: Number(raw[0]), away: Number(raw[1]), pen: raw[2] || null };
  if (typeof raw === "object") return { home: Number(raw.home), away: Number(raw.away), pen: raw.pen || null };
  return null;
}

function outcome(score) {
  if (!score) return null;
  if (score.home > score.away) return "H";
  if (score.home < score.away) return "A";
  return "D";
}

function fmt(score) {
  if (!score) return "—";
  return `${score.home}:${score.away}${score.pen ? " (pen.)" : ""}`;
}

function matchLabel(structure, wc, id) {
  const groupMatch = structure.matches.find((m) => m.id === id);
  if (groupMatch) return `${wc.teamName(groupMatch.home)} — ${wc.teamName(groupMatch.away)}`;
  for (const stage of Object.values(structure.knockout || {})) {
    const match = stage.find((m) => m.id === id);
    if (match) return `${match.homeRef} — ${match.awayRef}`;
  }
  return id;
}

function scorePrediction(pred, actual) {
  if (!pred || !actual) {
    return { icon: "⬜", points: 0, exact: 0, outcomeHit: 0, miss: 0, noPrediction: 1, mae: null };
  }
  const exact = pred.home === actual.home && pred.away === actual.away;
  const sameOutcome = outcome(pred) === outcome(actual);
  const sameDiff = pred.home - pred.away === actual.home - actual.away;
  const mae = Math.abs(pred.home - actual.home) + Math.abs(pred.away - actual.away);
  const points =
    (exact ? 5 : 0) +
    (!exact && sameOutcome ? 2 : 0) +
    (!exact && sameOutcome && sameDiff ? 1 : 0) +
    (!exact && sameOutcome && mae <= 1 ? 1 : 0);

  if (exact) return { icon: "🟩", points, exact: 1, outcomeHit: 1, miss: 0, noPrediction: 0, mae };
  if (sameOutcome) return { icon: "🟨", points, exact: 0, outcomeHit: 1, miss: 0, noPrediction: 0, mae };
  return { icon: "🟥", points, exact: 0, outcomeHit: 0, miss: 1, noPrediction: 0, mae };
}

try {
  const structure = JSON.parse(await loadText(`${BASE}/wc2026-structure.json`));
  const engineSrc = await loadText(`${BASE}/wc2026-engine.js`);
  const wcLib = (0, eval)(`${engineSrc}; ({ createWc2026Engine, parseScoresFromMarkdown })`);
  const actualRaw = JSON.parse(await loadText(`${BASE}/actual-results.json`));
  const actualMatches = Object.fromEntries(
    Object.entries(actualRaw.matches || {})
      .map(([id, raw]) => [id, asScore(raw)])
      .filter(([, score]) => score && Number.isFinite(score.home) && Number.isFinite(score.away))
  );

  const playerScores = {};
  for (const player of PLAYERS) {
    playerScores[player.key] = wcLib.parseScoresFromMarkdown(await loadText(player.file));
  }
  const wc = wcLib.createWc2026Engine(structure, {});
  const actualIds = Object.keys(actualMatches).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  dv.paragraph(`Source: **${actualRaw.source || "unknown"}**, updated: **${actualRaw.updatedAt || "never"}**.`);

  if (actualIds.length === 0) {
    dv.paragraph("⚠️ No actual scores found in `actual-results.json` yet.");
  } else {
    const totals = {};
    for (const player of PLAYERS) {
      totals[player.key] = { label: player.label, points: 0, exact: 0, outcomeHit: 0, miss: 0, noPrediction: 0, maeSum: 0, maeCount: 0 };
    }

    const rows = actualIds.map((id) => {
      const actual = actualMatches[id];
      const row = [id, matchLabel(structure, wc, id), fmt(actual)];
      for (const player of PLAYERS) {
        const pred = asScore(playerScores[player.key][id]);
        const scored = scorePrediction(pred, actual);
        const total = totals[player.key];
        total.points += scored.points;
        total.exact += scored.exact;
        total.outcomeHit += scored.outcomeHit;
        total.miss += scored.miss;
        total.noPrediction += scored.noPrediction;
        if (scored.mae != null) {
          total.maeSum += scored.mae;
          total.maeCount += 1;
        }
        row.push(`${scored.icon} ${fmt(pred)} · ${scored.points} pts`);
      }
      return row;
    });

    dv.header(2, "Summary");
    dv.table(
      ["Prediction", "Points", "Exact scores", "Outcomes", "Misses", "No prediction", "Avg goal error"],
      PLAYERS.map((player) => {
        const total = totals[player.key];
        return [
          total.label,
          total.points,
          total.exact,
          total.outcomeHit,
          total.miss,
          total.noPrediction,
          total.maeCount ? (total.maeSum / total.maeCount).toFixed(2) : "—",
        ];
      }).sort((a, b) => b[1] - a[1])
    );

    dv.header(2, "Matches");
    dv.table(["Match", "Fixture", "Actual", ...PLAYERS.map((p) => p.label)], rows);
  }
} catch (error) {
  dv.paragraph(`⚠️ ${error.message}`);
}
```

## Legend

- 🟩 exact score
- 🟨 correct outcome
- 🟥 wrong outcome
- ⬜ no prediction

Scoring: exact score = 5; correct outcome = 2; optional +1 for exact goal difference or a very close score.
