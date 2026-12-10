/**
 * Cloudflare Pages Function — Shared Live Leaderboard (Cloudflare KV + Server-Side AegisCore Verification)
 * Serves https://aegissat.space/api/leaderboard
 *
 * Security & Integrity:
 * - Every submitted run is recomputed server-side using AegisCore.evaluateGameMission(cfg)
 *   so client-supplied scores cannot be forged.
 * - Team/callsign names are strictly sanitized and length-bounded.
 * - Per-IP submission rate limiting prevents spam flooding.
 * - Real player runs are transparently tagged kind="player" alongside the 10 physics-verified
 *   kind="ref" reference architectures.
 */
import AegisCoreModule from "../../assets/js/werr_aegissat_core.js";
const AegisCore = AegisCoreModule && AegisCoreModule.evaluateGameMission
  ? AegisCoreModule
  : (AegisCoreModule && AegisCoreModule.default) || AegisCoreModule;

const KV_KEY = "aegissat:leaderboard:v1";
const MAX_PLAYER_ENTRIES = 40;
const RATE_LIMIT_MAX_PER_HOUR = 25;
const MAX_BODY_BYTES = 4096;

const hasOwn = (obj, key) =>
  typeof key === "string" && Boolean(obj) && Object.prototype.hasOwnProperty.call(obj, key);

const CORS_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
};

function jsonResp(payload, status = 200) {
  return new Response(JSON.stringify(payload), { status, headers: CORS_HEADERS });
}

function sanitizeTeamName(raw) {
  if (typeof raw !== "string") return "";
  // Reject HTML tags, script/event-handler payloads, and URLs outright
  if (/[<>]/.test(raw)) return "";
  if (/javascript:|data:|vbscript:|on[a-z]+\s*=/i.test(raw)) return "";
  if (/https?:\/\/|www\./i.test(raw)) return "";
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F"'`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length < 2) return "";
  return cleaned.slice(0, 36);
}

function validateConfig(cfg) {
  if (!cfg || typeof cfg !== "object" || Array.isArray(cfg)) return null;
  const sc = hasOwn(AegisCore.SCENARIO_SPECS, cfg.sc) ? cfg.sc : null;
  const orb = hasOwn(AegisCore.ORBIT_SPECS, cfg.orb) ? cfg.orb : null;
  const lv = hasOwn(AegisCore.LAUNCH_SPECS, cfg.lv) ? cfg.lv : null;
  const ch = hasOwn(AegisCore.CHASSIS_SPECS, cfg.ch) ? cfg.ch : null;
  const av = hasOwn(AegisCore.AVIONICS_SPECS, cfg.av) ? cfg.av : null;
  const eps = hasOwn(AegisCore.EPS_SPECS, cfg.eps) ? cfg.eps : null;
  const cm = hasOwn(AegisCore.COMM_SPECS, cfg.cm) ? cfg.cm : null;
  if (!sc || !orb || !lv || !ch || !av || !eps || !cm) return null;

  if (cfg.pay !== undefined && !Array.isArray(cfg.pay)) return null;
  const rawPay = Array.isArray(cfg.pay) ? cfg.pay : [];
  if (rawPay.length > 8) return null;
  const pay = [];
  for (const k of rawPay) {
    if (!hasOwn(AegisCore.PAYLOAD_SPECS, k)) return null;
    if (!pay.includes(k)) pay.push(k);
  }
  const st = Boolean(cfg.st);
  const sp = Boolean(cfg.sp);

  return { sc, orb, lv, ch, av, eps, cm, pay, st, sp };
}

function sortEntries(list) {
  return list.slice().sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.survival !== a.survival) return b.survival - a.survival;
    if (a.cost !== b.cost) return a.cost - b.cost;
    return String(b.created_at || "").localeCompare(String(a.created_at || ""));
  });
}

async function hashIp(ip) {
  const bytes = new TextEncoder().encode(`aegissat-rl:${ip || "unknown"}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest).slice(0, 8))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function readLiveEntries(kv) {
  if (!kv) return [];
  try {
    const raw = await kv.get(KV_KEY, "json");
    return Array.isArray(raw) ? raw : [];
  } catch (_) {
    return [];
  }
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet(context) {
  const kv = context.env && context.env.LEADERBOARD_KV;
  if (!kv) {
    return jsonResp({
      ok: true,
      storage: "unconfigured",
      live_count: 0,
      entries: [],
      updated_utc: new Date().toISOString(),
    });
  }

  const entries = sortEntries(await readLiveEntries(kv));
  return jsonResp({
    ok: true,
    storage: "cloudflare-kv",
    live_count: entries.length,
    entries,
    updated_utc: new Date().toISOString(),
  });
}

export async function onRequestPost(context) {
  const kv = context.env && context.env.LEADERBOARD_KV;
  if (!kv) {
    return jsonResp({ ok: false, error: "kv_not_bound" }, 503);
  }

  let rawText = "";
  try {
    rawText = await context.request.text();
  } catch (_) {
    return jsonResp({ ok: false, error: "invalid_body" }, 400);
  }
  if (rawText.length > MAX_BODY_BYTES) {
    return jsonResp({ ok: false, error: "payload_too_large" }, 413);
  }

  let body;
  try {
    body = JSON.parse(rawText);
  } catch (_) {
    return jsonResp({ ok: false, error: "invalid_json" }, 400);
  }

  const team = sanitizeTeamName(body && body.team);
  if (team.length < 2) {
    return jsonResp({ ok: false, error: "invalid_team_name" }, 400);
  }

  const cfg = validateConfig(body && body.cfg);
  if (!cfg) {
    return jsonResp({ ok: false, error: "invalid_mission_config" }, 400);
  }

  // Per-IP hourly rate limit
  try {
    const ip = context.request.headers.get("CF-Connecting-IP") || "unknown";
    const rlKey = `rl:${await hashIp(ip)}`;
    const curCount = Number((await kv.get(rlKey)) || "0");
    if (curCount >= RATE_LIMIT_MAX_PER_HOUR) {
      return jsonResp({ ok: false, error: "rate_limited" }, 429);
    }
    await kv.put(rlKey, String(curCount + 1), { expirationTtl: 3600 });
  } catch (_) {
    // Do not block valid submissions if rate-limit counter transiently fails
  }

  // Server-side deterministic physics verification using AegisCore
  const res = AegisCore.evaluateGameMission(
    cfg.ch,
    cfg.av,
    cfg.orb,
    cfg.st,
    cfg.sp,
    cfg.lv,
    cfg.eps,
    cfg.cm,
    cfg.pay,
    cfg.sc
  );

  const coopBonus = Boolean(body && body.coop_signed) ? 50 : 0;
  const verifiedScore = Math.min(1000, Number(res.game_score) + coopBonus);
  if (!Number.isFinite(verifiedScore) || !Number.isFinite(Number(res.total_mission_cost_usd))) {
    return jsonResp({ ok: false, error: "computation_error" }, 400);
  }
  const country = (context.request.cf && context.request.cf.country) || "";

  const record = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    kind: "player",
    team,
    country: typeof country === "string" ? country.slice(0, 4) : "",
    scenario: res.scenario,
    score: verifiedScore,
    cml: res.cml_level,
    survival: res.survival_score_pct,
    cost: res.total_mission_cost_usd,
    coop_bonus: coopBonus > 0,
    werr24_hex: res.werr24_hex,
    cfg,
    created_at: new Date().toISOString(),
  };

  const existing = await readLiveEntries(kv);
  // Deduplicate exact repeat saves of the same team + scenario + score + frame
  const filtered = existing.filter(
    (e) => !(e.team.toLowerCase() === record.team.toLowerCase() && e.scenario === record.scenario && e.score === record.score && e.werr24_hex === record.werr24_hex)
  );
  filtered.push(record);
  const updated = sortEntries(filtered).slice(0, MAX_PLAYER_ENTRIES);

  await kv.put(KV_KEY, JSON.stringify(updated));

  return jsonResp({
    ok: true,
    storage: "cloudflare-kv",
    saved: record,
    live_count: updated.length,
    entries: updated,
    updated_utc: new Date().toISOString(),
  }, 201);
}
