---
title: WC 2026 Bracket
tags:
  - football
  - prediction
  - wc2026
aliases:
  - World Cup 2026 bracket
---

# WC 2026 — bracket view

> [!tip] Quick start
> 1. Open [[Scores]] — **everything is filled in there**.
> 2. Group stage: use the **Score** column. Knockout: scroll to **Upcoming pairings** in Scores for team names, then enter scores in the knockout tables.
> 3. Knockout draw: `1:1 (home)` or `1:1 (away)`.

![[Scores]]

```dataviewjs
const BASE = dv.current().file.folder;

async function mustLoad(path) {
  const raw = await dv.io.load(path);
  if (raw == null || raw === "") {
    dv.paragraph(`⚠️ File not found: \`${path}\`. Keep all files in the same folder.`);
    return null;
  }
  return raw;
}

const structureRaw = await mustLoad(`${BASE}/wc2026-structure.json`);
if (!structureRaw) return;
const structure = JSON.parse(structureRaw);

const scoresMd = await mustLoad(`${BASE}/Scores.md`);
if (!scoresMd) return;

const engineSrc = await mustLoad(`${BASE}/wc2026-engine.js`);
if (!engineSrc) return;
const wcLib = (0, eval)(`${engineSrc}; ({ createWc2026Engine, parseScoresFromMarkdown, renderKnockoutListWithWinners })`);
const scoresRaw = wcLib.parseScoresFromMarkdown(scoresMd);
const wc = wcLib.createWc2026Engine(structure, scoresRaw);
const { filled, total } = wc.countFilled();

dv.header(2, "Prediction status");
dv.paragraph(`**${filled}** of **${total}** matches filled.`);

dv.header(2, "Group stage");

const standings = wc.allGroupStandings();
const groupLetters = Object.keys(standings).sort();

for (const g of groupLetters) {
  const st = standings[g];
  const status = st.complete ? "✅" : `⏳ ${st.played}/${st.expected}`;
  dv.header(3, `Group ${g} ${status}`);

  const tableRows = st.ranking.map((r, i) => [
    st.complete ? i + 1 : "—",
    wc.teamName(r.team),
    r.played,
    r.pts ?? 0,
    r.gd ?? 0,
    r.gf ?? 0,
  ]);
  dv.table(["#", "Team", "P", "Pts", "GD", "GF"], tableRows);

  const fixtures = structure.matches
    .filter((m) => m.group === g)
    .map((m) => [
      m.id,
      wc.teamName(m.home),
      wc.formatScore(m.id),
      wc.teamName(m.away),
    ]);
  dv.table(["Match", "Home", "Score", "Away"], fixtures);
}

dv.header(2, "Best third-place teams");

const thirds = wc.computeThirdPlaces();
const tpInfo = wc.tpState();
if (thirds.length === 0) {
  dv.paragraph("_Fill in all group-stage matches first._");
} else {
  if (!tpInfo.qualified) {
    dv.paragraph("⚠️ _Could not assign 8 third-place teams to Round of 32 slots — check group scores._");
  }
  const rows = thirds.map((t, i) => {
    const inBracket = tpInfo.top8.some((x) => x.team === t.team);
    return [
      i + 1,
      `3${t.group}`,
      wc.teamName(t.team),
      t.pts,
      t.gd,
      t.gf,
      inBracket ? "✅ R32" : "❌",
    ];
  });
  dv.table(["#", "Place", "Team", "Pts", "GD", "GF", "Status"], rows);
}

dv.header(2, "Knockout");

for (const [key, label] of [
  ["round32", "Round of 32"],
  ["round16", "Round of 16"],
  ["quarterfinals", "Quarter-finals"],
  ["semifinals", "Semi-finals"],
  ["thirdPlace", "Third place"],
  ["final", "Final"],
]) {
  wcLib.renderKnockoutListWithWinners(dv, wc, key, label);
}

const resolved = wc.resolveKnockout();
const final = resolved["F-01"];
if (final?.winner) {
  dv.header(2, "🏆 Champion");
  dv.paragraph(`**${wc.teamName(final.winner)}** — ${wc.formatScore("F-01")} in the final vs ${wc.teamName(final.loser)}.`);
}
```
