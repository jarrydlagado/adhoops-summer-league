// Proxies published Google Sheets CSV exports through our own origin.
// Google's CSV endpoint responds with a cross-origin redirect that omits
// CORS headers on the redirect hop itself; Safari enforces CORS on every
// hop of a redirect chain (Chrome doesn't), so fetching it directly from
// the browser fails on Safari/iOS. Fetching it here, server-to-server,
// sidesteps CORS entirely — the browser only ever talks to our own origin.
const SHEET_URLS = {
  teams: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRwsL2x3Uh6m9Pef8a11MLg2vckANYtYInZsBZNcycfoJdZypAy0Y9Tgrg5XPgX_9qpctmC11n6PMoT/pub?gid=0&single=true&output=csv",
  rosters: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRwsL2x3Uh6m9Pef8a11MLg2vckANYtYInZsBZNcycfoJdZypAy0Y9Tgrg5XPgX_9qpctmC11n6PMoT/pub?gid=1338054485&single=true&output=csv",
  playerStats: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRwsL2x3Uh6m9Pef8a11MLg2vckANYtYInZsBZNcycfoJdZypAy0Y9Tgrg5XPgX_9qpctmC11n6PMoT/pub?gid=1236138217&single=true&output=csv",
  teamStats: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRwsL2x3Uh6m9Pef8a11MLg2vckANYtYInZsBZNcycfoJdZypAy0Y9Tgrg5XPgX_9qpctmC11n6PMoT/pub?gid=929087084&single=true&output=csv",
  schedule: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRwsL2x3Uh6m9Pef8a11MLg2vckANYtYInZsBZNcycfoJdZypAy0Y9Tgrg5XPgX_9qpctmC11n6PMoT/pub?gid=1169690604&single=true&output=csv",
  announcements: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRwsL2x3Uh6m9Pef8a11MLg2vckANYtYInZsBZNcycfoJdZypAy0Y9Tgrg5XPgX_9qpctmC11n6PMoT/pub?gid=558387711&single=true&output=csv",
  photos: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRwsL2x3Uh6m9Pef8a11MLg2vckANYtYInZsBZNcycfoJdZypAy0Y9Tgrg5XPgX_9qpctmC11n6PMoT/pub?gid=1960270515&single=true&output=csv",
};

module.exports = async (req, res) => {
  const sheet = req.query.sheet;
  const url = SHEET_URLS[sheet];

  if (!url) {
    res.status(400).json({ error: "Unknown sheet" });
    return;
  }

  try {
    const upstream = await fetch(url);
    if (!upstream.ok) {
      res.status(502).json({ error: `Upstream error ${upstream.status}` });
      return;
    }
    const text = await upstream.text();
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=60, s-maxage=300, stale-while-revalidate=300");
    res.status(200).send(text);
  } catch (err) {
    res.status(502).json({ error: "Upstream fetch failed" });
  }
};
