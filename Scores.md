---
title: WC 2026 Scores
tags:
  - football
  - prediction
  - wc2026
aliases:
  - World Cup 2026 scores
---

# WC 2026 — enter scores

> [!tip] How to fill in
> - Type the score in the **Score** column: `2:1` or `2-1`.
> - Empty / `—` = match not played yet.
> - **Work in this one file** — you don't need to open Bracket for knockout scores.
> - Knockout draw: `1:1 (home)` or `1:1 (away)` for penalties.
> - After the group stage, scroll to **Upcoming pairings** — team names appear there automatically.

Full bracket view (optional): [[Bracket]]

## Group stage

### Group A

| Match | Home         | Score | Away         |
| :---- | :----------- | :---: | :----------- |
| A1    | Mexico       |   —   | South Africa |
| A2    | South Korea  |   —   | Czechia      |
| A3    | Czechia      |   —   | South Africa |
| A4    | Mexico       |   —   | South Korea  |
| A5    | Czechia      |   —   | Mexico       |
| A6    | South Africa |   —   | South Korea  |

### Group B

| Match | Home                   | Score | Away                   |
| :---- | :--------------------- | :---: | :--------------------- |
| B1    | Canada                 |   —   | Bosnia and Herzegovina |
| B2    | Qatar                  |   —   | Switzerland            |
| B3    | Switzerland            |   —   | Bosnia and Herzegovina |
| B4    | Canada                 |   —   | Qatar                  |
| B5    | Switzerland            |   —   | Canada                 |
| B6    | Bosnia and Herzegovina |   —   | Qatar                  |

### Group C

| Match | Home     | Score | Away     |
| :---- | :------- | :---: | :------- |
| C1    | Brazil   |   —   | Morocco  |
| C2    | Haiti    |   —   | Scotland |
| C3    | Scotland |   —   | Morocco  |
| C4    | Brazil   |   —   | Haiti    |
| C5    | Scotland |   —   | Brazil   |
| C6    | Morocco  |   —   | Haiti    |

### Group D

| Match | Home          | Score | Away      |
| :---- | :------------ | :---: | :-------- |
| D1    | United States |   —   | Paraguay  |
| D2    | Australia     |   —   | Türkiye   |
| D3    | United States |   —   | Australia |
| D4    | Türkiye       |   —   | Paraguay  |
| D5    | Türkiye       |   —   | United States |
| D6    | Paraguay      |   —   | Australia |

### Group E

| Match | Home        | Score | Away      |
| :---- | :---------- | :---: | :-------- |
| E1    | Germany     |   —   | Curaçao   |
| E2    | Ivory Coast |   —   | Ecuador   |
| E3    | Germany     |   —   | Ivory Coast |
| E4    | Ecuador     |   —   | Curaçao   |
| E5    | Ecuador     |   —   | Germany   |
| E6    | Curaçao     |   —   | Ivory Coast |

### Group F

| Match | Home        | Score | Away    |
| :---- | :---------- | :---: | :------ |
| F1    | Netherlands |   —   | Japan   |
| F2    | Sweden      |   —   | Tunisia |
| F3    | Netherlands |   —   | Sweden  |
| F4    | Tunisia     |   —   | Japan   |
| F5    | Japan       |   —   | Sweden  |
| F6    | Tunisia     |   —   | Netherlands |

### Group G

| Match | Home        | Score | Away        |
| :---- | :---------- | :---: | :---------- |
| G1    | Belgium     |   —   | Egypt       |
| G2    | Iran        |   —   | New Zealand |
| G3    | Belgium     |   —   | Iran        |
| G4    | New Zealand |   —   | Egypt       |
| G5    | Egypt       |   —   | Iran        |
| G6    | New Zealand |   —   | Belgium     |

### Group H

| Match | Home         | Score | Away         |
| :---- | :----------- | :---: | :----------- |
| H1    | Spain        |   —   | Cape Verde   |
| H2    | Saudi Arabia |   —   | Uruguay      |
| H3    | Spain        |   —   | Saudi Arabia |
| H4    | Uruguay      |   —   | Cape Verde   |
| H5    | Cape Verde   |   —   | Saudi Arabia |
| H6    | Uruguay      |   —   | Spain        |

### Group I

| Match | Home    | Score | Away    |
| :---- | :------ | :---: | :------ |
| I1    | France  |   —   | Senegal |
| I2    | Iraq    |   —   | Norway  |
| I3    | France  |   —   | Iraq    |
| I4    | Norway  |   —   | Senegal |
| I5    | Norway  |   —   | France  |
| I6    | Senegal |   —   | Iraq    |

### Group J

| Match | Home      | Score | Away    |
| :---- | :-------- | :---: | :------ |
| J1    | Argentina |   —   | Algeria |
| J2    | Austria   |   —   | Jordan  |
| J3    | Argentina |   —   | Austria |
| J4    | Jordan    |   —   | Algeria |
| J5    | Algeria   |   —   | Austria |
| J6    | Jordan    |   —   | Argentina |

### Group K

| Match | Home       | Score | Away     |
| :---- | :--------- | :---: | :------- |
| K1    | Portugal   |   —   | DR Congo |
| K2    | Uzbekistan |   —   | Colombia |
| K3    | Portugal   |   —   | Uzbekistan |
| K4    | Colombia   |   —   | DR Congo |
| K5    | Colombia   |   —   | Portugal |
| K6    | DR Congo   |   —   | Uzbekistan |

### Group L

| Match | Home    | Score | Away    |
| :---- | :------ | :---: | :------ |
| L1    | England |   —   | Croatia |
| L2    | Ghana   |   —   | Panama  |
| L3    | England |   —   | Ghana   |
| L4    | Panama  |   —   | Croatia |
| L5    | Panama  |   —   | England |
| L6    | Croatia |   —   | Ghana   |

---

## Upcoming pairings (auto-updated)

```dataviewjs
try {
  const engineSrc = await dv.io.load(`${dv.current().file.folder}/wc2026-engine.js`);
  const lib = (0, eval)(`${engineSrc}; ({ bootWc2026, renderScoresHelper })`);
  const { wc } = await lib.bootWc2026(dv);
  const scoresMd = await dv.io.load(dv.current().file.path);
  lib.renderScoresHelper(dv, wc, scoresMd);
} catch (e) {
  dv.paragraph(`⚠️ ${e.message}`);
}
```

## Knockout — enter scores

> [!note] Team names for each pairing appear in **Upcoming pairings** above. Here you only need the match ID and score.

### Round of 32 (1/16 finals)

| Match  | Score |
| :----- | :---: |
| R32-01 |   —   |
| R32-02 |   —   |
| R32-03 |   —   |
| R32-04 |   —   |
| R32-05 |   —   |
| R32-06 |   —   |
| R32-07 |   —   |
| R32-08 |   —   |
| R32-09 |   —   |
| R32-10 |   —   |
| R32-11 |   —   |
| R32-12 |   —   |
| R32-13 |   —   |
| R32-14 |   —   |
| R32-15 |   —   |
| R32-16 |   —   |

### Round of 16 (1/8 finals)

| Match  | Score |
| :----- | :---: |
| R16-01 |   —   |
| R16-02 |   —   |
| R16-03 |   —   |
| R16-04 |   —   |
| R16-05 |   —   |
| R16-06 |   —   |
| R16-07 |   —   |
| R16-08 |   —   |

### Quarter-finals (1/4 finals)

| Match | Score |
| :---- | :---: |
| QF-01 |   —   |
| QF-02 |   —   |
| QF-03 |   —   |
| QF-04 |   —   |

### Semi-finals (1/2 finals)

| Match | Score |
| :---- | :---: |
| SF-01 |   —   |
| SF-02 |   —   |

### Third place

| Match | Score |
| :---- | :---: |
| TP-01 |   —   |

### Final

| Match | Score |
| :---- | :---: |
| F-01  |   —   |
