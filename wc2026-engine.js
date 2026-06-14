// WC 2026 bracket engine — loaded by DataviewJS in Bracket.md / Scores.md

const MATCH_ID_RE = /^([A-L]\d|R32-\d{2}|R16-\d{2}|QF-\d{2}|SF-\d{2}|TP-01|F-01)$/;

function parseScoreText(text) {
  if (text == null) return null;
  let raw = String(text).trim();
  if (!raw || raw === "—" || raw === "–" || raw === "-") return null;

  let pen = null;
  const penMatch = raw.match(/\(([^)]+)\)\s*$/);
  if (penMatch) {
    const p = penMatch[1].trim().toLowerCase();
    if (["h", "home"].includes(p)) pen = "home";
    else if (["a", "away"].includes(p)) pen = "away";
    raw = raw.replace(/\s*\([^)]+\)\s*$/, "").trim();
  }

  const m = raw.match(/^(\d+)\s*[:\-–]\s*(\d+)$/);
  if (!m) return null;
  const score = { home: Number(m[1]), away: Number(m[2]), pen };
  return score;
}

function getAllMatchIds(structure) {
  const ids = structure.matches.map((m) => m.id);
  for (const stage of Object.values(structure.knockout || {})) {
    for (const m of stage) ids.push(m.id);
  }
  return ids;
}

function isHeaderRow(line) {
  return /^\|\s*(Match|Матч)\s*\|/i.test(line);
}

function parseScoresFromMarkdown(content) {
  const scores = {};
  for (const line of content.split("\n")) {
    if (!line.trim().startsWith("|")) continue;
    if (/^\|\s*:?-{3,}/.test(line)) continue;
    if (isHeaderRow(line)) continue;

    const cols = line.split("|").map((c) => c.trim()).filter((_, i, arr) => i > 0 && i < arr.length - 1);
    if (cols.length < 2) continue;

    const id = cols[0];
    if (!MATCH_ID_RE.test(id)) continue;

    let scoreCol = null;
    if (cols.length >= 4) scoreCol = cols[2];
    else if (cols.length === 3) scoreCol = cols[2];
    else if (cols.length === 2) scoreCol = cols[1];

    const parsed = parseScoreText(scoreCol);
    if (parsed) scores[id] = parsed;
  }
  return scores;
}

function createWc2026Engine(structure, scoresRaw) {
  const teams = structure.teams;
  const settings = structure.settings;
  const allMatchIds = getAllMatchIds(structure);

  function normalizeScore(raw) {
    if (raw == null) return null;
    if (Array.isArray(raw)) {
      if (raw.length < 2 || raw[0] == null || raw[1] == null) return null;
      return { home: Number(raw[0]), away: Number(raw[1]), pen: raw[2] || null };
    }
    if (typeof raw === "object") {
      if (raw.home == null || raw.away == null) return null;
      return { home: Number(raw.home), away: Number(raw.away), pen: raw.pen || null };
    }
    return null;
  }

  const scores = {};
  for (const id of allMatchIds) {
    scores[id] = normalizeScore(scoresRaw?.[id]);
  }
  for (const [id, raw] of Object.entries(scoresRaw || {})) {
    if (id.startsWith("_")) continue;
    if (MATCH_ID_RE.test(id)) scores[id] = normalizeScore(raw);
  }

  function teamName(id) {
    return teams[id] || id || "—";
  }

  function matchStats(teamId, matchList) {
    const s = { team: teamId, pts: 0, gf: 0, ga: 0, gd: 0, played: 0 };
    for (const m of matchList) {
      const sc = scores[m.id];
      if (!sc) continue;
      const { home, away } = sc;
      if (m.home === teamId) {
        s.played++;
        s.gf += home;
        s.ga += away;
        if (home > away) s.pts += settings.pointsWin;
        else if (home < away) s.pts += settings.pointsLoss;
        else s.pts += settings.pointsDraw;
      } else if (m.away === teamId) {
        s.played++;
        s.gf += away;
        s.ga += home;
        if (away > home) s.pts += settings.pointsWin;
        else if (away < home) s.pts += settings.pointsLoss;
        else s.pts += settings.pointsDraw;
      }
    }
    s.gd = s.gf - s.ga;
    return s;
  }

  function miniLeagueCompare(a, b, miniMatches) {
    const ma = matchStats(a, miniMatches);
    const mb = matchStats(b, miniMatches);
    if (mb.pts !== ma.pts) return mb.pts - ma.pts;
    if (mb.gd !== ma.gd) return mb.gd - ma.gd;
    if (mb.gf !== ma.gf) return mb.gf - ma.gf;
    return a.localeCompare(b);
  }

  function sortGroupTeams(groupId) {
    const groupTeams = structure.groups[groupId] || [];
    const groupMatches = structure.matches.filter((m) => m.group === groupId);
    const expected = groupTeams.length * (groupTeams.length - 1) / 2;
    const played = groupMatches.filter((m) => scores[m.id]).length;
    if (played < expected) {
      return { complete: false, played, expected, ranking: groupTeams.map((t) => ({ team: t, ...matchStats(t, groupMatches) })) };
    }

    let ranking = [...groupTeams];
    ranking.sort((a, b) => {
      const sa = matchStats(a, groupMatches);
      const sb = matchStats(b, groupMatches);
      if (sb.pts !== sa.pts) return sb.pts - sa.pts;
      if (sb.gd !== sa.gd) return sb.gd - sa.gd;
      if (sb.gf !== sa.gf) return sb.gf - sa.gf;
      return 0;
    });

    let i = 0;
    while (i < ranking.length) {
      const sa = matchStats(ranking[i], groupMatches);
      let j = i + 1;
      while (j < ranking.length) {
        const sj = matchStats(ranking[j], groupMatches);
        if (sj.pts === sa.pts && sj.gd === sa.gd && sj.gf === sa.gf) j++;
        else break;
      }
      if (j - i > 1) {
        const tied = ranking.slice(i, j);
        const mini = groupMatches.filter((m) => tied.includes(m.home) && tied.includes(m.away));
        tied.sort((a, b) => miniLeagueCompare(a, b, mini));
        ranking.splice(i, j - i, ...tied);
      }
      i = j;
    }

    return {
      complete: true,
      played,
      expected,
      ranking: ranking.map((team, idx) => ({ team, pos: idx + 1, ...matchStats(team, groupMatches) })),
    };
  }

  function allGroupStandings() {
    const out = {};
    for (const g of Object.keys(structure.groups).sort()) {
      out[g] = sortGroupTeams(g);
    }
    return out;
  }

  function resolveGroupRef(ref) {
    const m = ref.match(/^([A-L])([123])$/);
    if (!m) return null;
    const [, group, pos] = m;
    const st = sortGroupTeams(group);
    if (!st.complete) return null;
    const row = st.ranking[Number(pos) - 1];
    return row ? row.team : null;
  }

  function computeThirdPlaces() {
    const thirds = [];
    for (const g of Object.keys(structure.groups).sort()) {
      const st = sortGroupTeams(g);
      if (!st.complete) continue;
      const third = st.ranking[2];
      if (third) thirds.push({ group: g, team: third.team, pts: third.pts, gd: third.gd, gf: third.gf });
    }
    thirds.sort((a, b) => {
      if (b.pts !== a.pts) return b.pts - a.pts;
      if (b.gd !== a.gd) return b.gd - a.gd;
      if (b.gf !== a.gf) return b.gf - a.gf;
      return a.group.localeCompare(b.group);
    });
    return thirds;
  }

  function assignThirdPlaces() {
    const thirds = computeThirdPlaces();
    const mapping = structure.mappingThirdPlace || {};
    const tpMatches = (structure.knockout.round32 || []).filter((m) => m.homeRef === "TP" || m.awayRef === "TP");
    const slots = [...tpMatches].sort((a, b) => (mapping[a.id]?.length || 99) - (mapping[b.id]?.length || 99));

    function tryAssign(pool) {
      function backtrack(slotIdx, remaining, assignments) {
        if (slotIdx === slots.length) return assignments;
        const match = slots[slotIdx];
        const allowed = mapping[match.id] || [];
        const slot = match.homeRef === "TP" ? "home" : "away";
        for (let i = 0; i < remaining.length; i++) {
          const pick = remaining[i];
          if (!allowed.includes(pick.group)) continue;
          const rest = remaining.slice(0, i).concat(remaining.slice(i + 1));
          const next = {
            ...assignments,
            [match.id]: { slot, team: pick.team, group: pick.group },
          };
          const res = backtrack(slotIdx + 1, rest, next);
          if (res) return res;
        }
        return null;
      }
      return backtrack(0, pool, {});
    }

    function choosePool(size) {
      function comb(start, picked) {
        if (picked.length === size) {
          const pool = picked.map((i) => thirds[i]);
          const assignments = tryAssign(pool);
          if (assignments) return { assignments, pool };
          return null;
        }
        for (let i = start; i < thirds.length; i++) {
          const res = comb(i + 1, picked.concat(i));
          if (res) return res;
        }
        return null;
      }
      return comb(0, []);
    }

    if (thirds.length < 12) {
      return { assignments: {}, top8: thirds.slice(0, 8), qualified: false };
    }

    let best = choosePool(8);
    if (!best) best = choosePool(9);
    if (!best) best = choosePool(10);

    if (!best) {
      return { assignments: {}, top8: thirds.slice(0, 8), qualified: false };
    }

    const usedTeams = new Set(Object.values(best.assignments).map((x) => x.team));
    const top8 = thirds.filter((t) => usedTeams.has(t.team));
    return { assignments: best.assignments, top8, qualified: true };
  }

  const tpState = () => assignThirdPlaces();

  function resolveRef(ref, winners, losers) {
    if (!ref) return null;
    const gm = resolveGroupRef(ref);
    if (gm) return gm;
    if (ref === "TP") return null;

    let m = ref.match(/^W-(.+)$/);
    if (m) return winners[m[1]] || null;
    m = ref.match(/^L-(.+)$/);
    if (m) return losers[m[1]] || null;
    return null;
  }

  function knockoutWinner(matchId, homeTeam, awayTeam) {
    const sc = scores[matchId];
    if (!sc || !homeTeam || !awayTeam) return { winner: null, loser: null, note: null };
    const { home, away, pen } = sc;
    if (home > away) return { winner: homeTeam, loser: awayTeam, note: null };
    if (away > home) return { winner: awayTeam, loser: homeTeam, note: null };
    if (pen === "home" || pen === homeTeam) return { winner: homeTeam, loser: awayTeam, note: "pens" };
    if (pen === "away" || pen === awayTeam) return { winner: awayTeam, loser: homeTeam, note: "pens" };
    return { winner: null, loser: null, note: "draw — add (home) or (away) for pens" };
  }

  function resolveKnockout() {
    const winners = {};
    const losers = {};
    const resolved = {};
    const { assignments } = tpState();

    const stages = [
      ["round32", "Round of 32"],
      ["round16", "Round of 16"],
      ["quarterfinals", "Quarter-finals"],
      ["semifinals", "Semi-finals"],
      ["thirdPlace", "Third place"],
      ["final", "Final"],
    ];

    for (const [key] of stages) {
      for (const m of structure.knockout[key] || []) {
        let home = resolveRef(m.homeRef, winners, losers);
        let away = resolveRef(m.awayRef, winners, losers);
        if (m.homeRef === "TP" && assignments[m.id]) home = assignments[m.id].team;
        if (m.awayRef === "TP" && assignments[m.id]) away = assignments[m.id].team;

        const sc = scores[m.id];
        const { winner, loser, note } = knockoutWinner(m.id, home, away);
        if (winner) winners[m.id] = winner;
        if (loser) losers[m.id] = loser;

        resolved[m.id] = { ...m, home, away, score: sc, winner, loser, note, stage: key };
      }
    }
    return resolved;
  }

  function formatScore(matchId) {
    const sc = scores[matchId];
    if (!sc) return "—";
    let s = `${sc.home}:${sc.away}`;
    if (sc.pen) s += " (pens)";
    return s;
  }

  function countFilled() {
    let filled = 0;
    for (const id of allMatchIds) {
      if (scores[id]) filled++;
    }
    return { filled, total: allMatchIds.length };
  }

  return {
    teams,
    scores,
    teamName,
    allGroupStandings,
    computeThirdPlaces,
    tpState,
    resolveKnockout,
    formatScore,
    countFilled,
    structure,
    parseScoresFromMarkdown,
    getAllMatchIds,
  };
}

async function mustLoadFile(dv, path) {
  const raw = await dv.io.load(path);
  if (raw == null || raw === "") return null;
  return raw;
}

async function bootWc2026(dv) {
  const base = dv.current().file.folder;
  const scoresFile = dv.current().file.path;
  const structureRaw = await mustLoadFile(dv, `${base}/wc2026-structure.json`);
  if (!structureRaw) throw new Error(`wc2026-structure.json not found in ${base}`);
  const structure = JSON.parse(structureRaw);
  const scoresMd = await mustLoadFile(dv, scoresFile);
  if (!scoresMd) throw new Error(`Could not read ${scoresFile}`);
  const scoresRaw = parseScoresFromMarkdown(scoresMd);
  const wc = createWc2026Engine(structure, scoresRaw);
  return { wc, structure };
}

function refLabel(ref) {
  if (ref === "TP") return "3rd place";
  const m = ref.match(/^([A-L])([123])$/);
  if (m) {
    const pos = { 1: "1st", 2: "2nd", 3: "3rd" }[m[2]];
    return `${pos} Group ${m[1]}`;
  }
  if (ref.startsWith("W-")) return `W ${ref.slice(2)}`;
  if (ref.startsWith("L-")) return `L ${ref.slice(2)}`;
  return ref;
}

function findScoreIssues(content, scoresRaw) {
  const issues = [];
  for (const line of content.split("\n")) {
    if (!line.trim().startsWith("|")) continue;
    if (/^\|\s*:?-{3,}/.test(line)) continue;
    if (isHeaderRow(line)) continue;
    const cols = line.split("|").map((c) => c.trim()).filter((_, i, arr) => i > 0 && i < arr.length - 1);
    if (cols.length < 2) continue;
    const id = cols[0];
    if (!MATCH_ID_RE.test(id)) continue;
    let scoreCol = cols.length >= 4 ? cols[2] : cols.length === 2 ? cols[1] : cols[2];
    if (!scoreCol || scoreCol === "—" || scoreCol === "-" || scoreCol === "–") continue;
    if (!scoresRaw[id]) issues.push(`**${id}** — invalid score "${scoreCol}"`);
  }
  return issues;
}

function displayTeam(wc, team, ref) {
  if (team) return String(wc.teamName(team));
  return `[${refLabel(ref)}]`;
}

function renderKnockoutListWithWinners(dv, wc, stageKey, label) {
  const resolved = wc.resolveKnockout();
  const ids = (wc.structure.knockout[stageKey] || []).map((m) => m.id);
  if (!ids.length) return;
  dv.header(3, label);
  const items = ids.map((id) => {
    const m = resolved[id];
    const home = displayTeam(wc, m.home, m.homeRef);
    const away = displayTeam(wc, m.away, m.awayRef);
    const score = wc.formatScore(m.id);
    let tail = "";
    if (m.note && !m.winner) tail = ` _(${m.note})_`;
    else if (m.winner) tail = ` → **${wc.teamName(m.winner)}**`;
    return `**${m.id}** — ${home} **${score}** ${away}${tail}`;
  });
  dv.list(items);
}

function renderKnockoutList(dv, wc, stageKey, label) {
  const resolved = wc.resolveKnockout();
  const ids = (wc.structure.knockout[stageKey] || []).map((m) => m.id);
  if (!ids.length) return;
  dv.header(4, label);
  const items = ids.map((id) => {
    const m = resolved[id];
    if (!m) return `**${id}** — data error`;
    const home = displayTeam(wc, m.home, m.homeRef);
    const away = displayTeam(wc, m.away, m.awayRef);
    const score = wc.formatScore(m.id);
    return `**${m.id}** — ${home} **${score}** ${away}`;
  });
  dv.list(items);
}

function renderScoresHelper(dv, wc, scoresMd) {
  const { filled, total } = wc.countFilled();
  const scoresRaw = parseScoresFromMarkdown(scoresMd);
  const issues = findScoreIssues(scoresMd, scoresRaw);

  dv.paragraph(`**${filled}/${total}** matches filled. Pairings refresh when you save this file.`);

  if (issues.length) {
    dv.paragraph("⚠️ **Score errors:**");
    dv.list(issues);
  }

  const standings = wc.allGroupStandings();
  const incomplete = Object.entries(standings).filter(([, st]) => !st.complete);
  if (incomplete.length) {
    dv.paragraph(
      `⚠️ **Incomplete groups** (knockout won't resolve fully): ${incomplete
        .map(([g, st]) => `**${g}** (${st.played}/${st.expected})`)
        .join(", ")}`
    );
  }

  const completeGroups = Object.entries(standings).filter(([, st]) => st.complete);
  if (completeGroups.length) {
    dv.header(3, "Group summaries");
    for (const [g] of completeGroups.sort((a, b) => a[0].localeCompare(b[0]))) {
      const st = standings[g];
      const line = st.ranking
        .slice(0, 3)
        .map((r, i) => `${i + 1}. ${wc.teamName(r.team)}`)
        .join(" · ");
      dv.paragraph(`**${g}:** ${line}`);
    }
  }

  const tpInfo = wc.tpState();
  if (incomplete.length === 0 && !tpInfo.qualified) {
    dv.paragraph("⚠️ Could not assign the 8 best third-place teams to Round of 32 slots.");
  }

  dv.header(3, "Upcoming pairings — enter scores in the tables below");
  renderKnockoutList(dv, wc, "round32", "Round of 32");
  renderKnockoutList(dv, wc, "round16", "Round of 16");
  renderKnockoutList(dv, wc, "quarterfinals", "Quarter-finals");
  renderKnockoutList(dv, wc, "semifinals", "Semi-finals");
  renderKnockoutList(dv, wc, "thirdPlace", "Third place");
  renderKnockoutList(dv, wc, "final", "Final");

  const final = wc.resolveKnockout()["F-01"];
  if (final?.winner) {
    dv.paragraph(`🏆 **Champion:** ${wc.teamName(final.winner)}`);
  }
}
