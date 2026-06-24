#!/usr/bin/env python3
"""Fetch real WC 2026 scores into actual-results.json.

No API keys are stored in this repository. Use environment variables:

  export FOOTBALL_DATA_TOKEN="..."
  python3 scripts/fetch_actual_scores.py

Manual fallback:

  cp actual-results.example.json actual-results.manual.json
  # edit actual-results.manual.json
  python3 scripts/fetch_actual_scores.py --provider manual
"""

from __future__ import annotations

import argparse
import json
import os
import re
import unicodedata
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


FOOTBALL_DATA_URL = "https://api.football-data.org/v4/competitions/WC/matches?season=2026"
API_FOOTBALL_URL = "https://v3.football.api-sports.io/fixtures?league=1&season=2026"

ALIASES = {
    "usa": "united states",
    "u s a": "united states",
    "cote d ivoire": "ivory coast",
    "côte d ivoire": "ivory coast",
    "côte d ivoire": "ivory coast",
    "bosnia herzegovina": "bosnia and herzegovina",
    "bosnia and herzegovina": "bosnia and herzegovina",
    "dr congo": "dr congo",
    "congo dr": "dr congo",
    "democratic republic of congo": "dr congo",
    "curaçao": "curacao",
    "curacao": "curacao",
    "cape verde": "cape verde",
    "cape verde islands": "cape verde",
    "turkey": "turkiye",
    "türkiye": "turkiye",
    "turkiye": "turkiye",
    "czech republic": "czechia",
}


def now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def norm_name(value: str | None) -> str:
    if not value:
        return ""
    value = value.lower().strip()
    value = unicodedata.normalize("NFKD", value)
    value = "".join(ch for ch in value if not unicodedata.combining(ch))
    value = value.replace("&", " and ")
    value = re.sub(r"[^a-z0-9]+", " ", value, flags=re.IGNORECASE).strip()
    value = re.sub(r"\s+", " ", value)
    return ALIASES.get(value, value)


def http_json(url: str, headers: dict[str, str] | None = None) -> Any:
    req = urllib.request.Request(url, headers=headers or {})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {exc.code} for {url}: {body[:500]}") from exc


def load_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, data: Any) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def score_obj(home: Any, away: Any, pen: str | None = None) -> dict[str, Any] | None:
    if home is None or away is None:
        return None
    out: dict[str, Any] = {"home": int(home), "away": int(away)}
    if pen in {"home", "away"}:
        out["pen"] = pen
    return out


def fetch_football_data(token: str) -> list[dict[str, Any]]:
    data = http_json(FOOTBALL_DATA_URL, {"X-Auth-Token": token})
    records = []
    for match in data.get("matches", []):
        full_time = (match.get("score") or {}).get("fullTime") or {}
        records.append(
            {
                "sourceId": str(match.get("id") or ""),
                "utcDate": match.get("utcDate"),
                "status": match.get("status"),
                "stage": match.get("stage") or match.get("matchday"),
                "group": match.get("group"),
                "homeName": ((match.get("homeTeam") or {}).get("name") or ""),
                "awayName": ((match.get("awayTeam") or {}).get("name") or ""),
                "score": score_obj(full_time.get("home"), full_time.get("away")),
            }
        )
    return records


def fetch_api_football(token: str) -> list[dict[str, Any]]:
    data = http_json(API_FOOTBALL_URL, {"x-apisports-key": token})
    records = []
    for item in data.get("response", []):
        goals = item.get("goals") or {}
        records.append(
            {
                "sourceId": str(((item.get("fixture") or {}).get("id")) or ""),
                "utcDate": (item.get("fixture") or {}).get("date"),
                "status": ((item.get("fixture") or {}).get("status") or {}).get("short"),
                "stage": (item.get("league") or {}).get("round"),
                "group": None,
                "homeName": ((item.get("teams") or {}).get("home") or {}).get("name") or "",
                "awayName": ((item.get("teams") or {}).get("away") or {}).get("name") or "",
                "score": score_obj(goals.get("home"), goals.get("away")),
            }
        )
    return records


def build_group_pair_map(structure: dict[str, Any]) -> dict[tuple[str, str], dict[str, Any]]:
    teams = structure["teams"]
    pair_map = {}
    for match in structure.get("matches", []):
        home = norm_name(teams.get(match["home"], match["home"]))
        away = norm_name(teams.get(match["away"], match["away"]))
        pair_map[tuple(sorted([home, away]))] = {"id": match["id"], "homeName": home, "awayName": away}
    return pair_map


def stage_key(raw: Any) -> str | None:
    text = str(raw or "").lower()
    if "last_32" in text or "round of 32" in text or "1/32" in text:
        return "round32"
    if "last_16" in text or "round of 16" in text or "1/16" in text:
        return "round16"
    if "quarter" in text or "1/4" in text:
        return "quarterfinals"
    if "semi" in text or "1/2" in text:
        return "semifinals"
    if "third" in text or "3rd" in text:
        return "thirdPlace"
    if "final" in text:
        return "final"
    return None


def map_records_to_local_ids(structure: dict[str, Any], records: list[dict[str, Any]]) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    pair_map = build_group_pair_map(structure)
    stage_counters: dict[str, int] = {}
    matches: dict[str, Any] = {}
    unmatched = []

    for record in records:
        if not record.get("score"):
            continue
        home = norm_name(record.get("homeName"))
        away = norm_name(record.get("awayName"))
        mapped = pair_map.get(tuple(sorted([home, away])))
        if mapped:
            score = record["score"]
            if home == mapped["homeName"]:
                matches[mapped["id"]] = score
            else:
                matches[mapped["id"]] = {"home": score["away"], "away": score["home"]}
            continue

        key = stage_key(record.get("stage"))
        if key and key in structure.get("knockout", {}):
            idx = stage_counters.get(key, 0)
            stage = structure["knockout"][key]
            if idx < len(stage):
                matches[stage[idx]["id"]] = record["score"]
                stage_counters[key] = idx + 1
                continue
        unmatched.append(record)

    return matches, unmatched


def merge_manual(base: Path, matches: dict[str, Any]) -> dict[str, Any]:
    manual_path = base / "actual-results.manual.json"
    if not manual_path.exists():
        return matches
    manual = load_json(manual_path)
    for match_id, score in (manual.get("matches") or {}).items():
        matches[match_id] = score
    return matches


def choose_provider(provider: str) -> str:
    if provider != "auto":
        return provider
    if os.getenv("FOOTBALL_DATA_TOKEN"):
        return "football-data"
    if os.getenv("API_FOOTBALL_KEY"):
        return "api-football"
    return "manual"


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch WC 2026 actual scores for Obsidian comparison.")
    parser.add_argument("--base", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--provider", choices=["auto", "football-data", "api-football", "manual"], default="auto")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    base = args.base.resolve()
    provider = choose_provider(args.provider)
    structure = load_json(base / "wc2026-structure.json")

    if provider == "football-data":
        token = os.getenv("FOOTBALL_DATA_TOKEN")
        if not token:
            raise SystemExit("FOOTBALL_DATA_TOKEN is required")
        records = fetch_football_data(token)
    elif provider == "api-football":
        token = os.getenv("API_FOOTBALL_KEY")
        if not token:
            raise SystemExit("API_FOOTBALL_KEY is required")
        records = fetch_api_football(token)
    else:
        records = []

    matches, unmatched = map_records_to_local_ids(structure, records)
    matches = merge_manual(base, matches)
    out = base / "actual-results.json"

    if provider == "manual" and not (base / "actual-results.manual.json").exists() and not matches:
        if out.exists() and (load_json(out).get("matches") or {}):
            print(f"No token/manual file found; keeping existing {out}.")
            return 0
        raise SystemExit("No token/manual file found. Set FOOTBALL_DATA_TOKEN or create actual-results.manual.json.")

    payload = {
        "source": provider,
        "updatedAt": now_iso(),
        "matches": matches,
        "unmatched": unmatched[:50],
        "notes": [
            "Generated locally; this file is intentionally ignored by git.",
            "Manual overrides from actual-results.manual.json win over fetched data.",
        ],
    }

    if args.dry_run:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
    else:
        write_json(out, payload)
        print(f"Wrote {out} with {len(matches)} scored matches from {provider}.")
        if unmatched:
            print(f"Unmatched scored records: {len(unmatched)} (kept in JSON for debugging).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
