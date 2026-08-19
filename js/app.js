// AD Hoops Summer League — app entry point.
// Feature modules (teams, rosters, stats, schedule, announcements, photos)
// hook into the section containers defined in index.html.

// TODO (next step): Men's/Women's sections (#mens-teams, #womens-teams,
// etc.) each have their own content container (mensTeamsContent,
// womensTeamsContent, ...) but nothing renders into them yet. Once
// CONFIG.SHEET_URLS has MensTeams/WomensTeams/etc. entries, wire up
// render calls for each — likely by parameterizing renderTeams/
// renderRosters/renderPlayerStats/renderTeamStats/renderSchedule below
// with a league + container id rather than the single hardcoded ids
// they currently use.

document.addEventListener("DOMContentLoaded", () => {
  initNav();
  initNavDropdowns();
  renderAnnouncements();
  renderPhotos();
});

function initNav() {
  const toggle = document.getElementById("navToggle");
  const nav = document.getElementById("siteNav");

  toggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", isOpen);
  });
}

function initNavDropdowns() {
  const dropdowns = document.querySelectorAll(".nav-dropdown");

  const closeDropdown = (dropdown) => {
    dropdown.classList.remove("open");
    dropdown.querySelector(".nav-dropdown-toggle").setAttribute("aria-expanded", "false");
  };

  dropdowns.forEach((dropdown) => {
    const toggleBtn = dropdown.querySelector(".nav-dropdown-toggle");

    toggleBtn.addEventListener("click", () => {
      const isOpen = dropdown.classList.contains("open");

      dropdowns.forEach(closeDropdown);

      if (!isOpen) {
        dropdown.classList.add("open");
        toggleBtn.setAttribute("aria-expanded", "true");
      }
    });

    dropdown.querySelectorAll(".nav-dropdown-link").forEach((link) => {
      link.addEventListener("click", () => {
        closeDropdown(dropdown);
        document.getElementById("siteNav").classList.remove("open");
        document.getElementById("navToggle").setAttribute("aria-expanded", "false");
      });
    });
  });

  document.addEventListener("click", (e) => {
    dropdowns.forEach((dropdown) => {
      if (!dropdown.contains(e.target)) closeDropdown(dropdown);
    });
  });
}

// ---------- CSV fetch/parse helpers ----------

// Multiple sections (Teams, Rosters, Schedule, Player Stats) all read the
// same team list — cache in-flight/completed requests per URL so a page
// load fetches each sheet once, not once per section.
const sheetRequestCache = new Map();

function fetchSheet(url) {
  if (!sheetRequestCache.has(url)) {
    const request = fetch(url)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Sheet request failed: ${response.status}`);
        }
        return response.text();
      })
      .then(parseCSV)
      .catch((err) => {
        sheetRequestCache.delete(url);
        throw err;
      });
    sheetRequestCache.set(url, request);
  }
  return sheetRequestCache.get(url);
}

// Parses CSV text into an array of row objects keyed by header.
// Handles quoted fields, embedded commas, and embedded newlines.
function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const nonEmptyRows = rows.filter((r) => r.some((cell) => cell.trim() !== ""));
  if (nonEmptyRows.length === 0) return [];

  const headers = nonEmptyRows[0].map((h) => h.trim());
  return nonEmptyRows.slice(1).map((r) => {
    const obj = {};
    headers.forEach((header, idx) => {
      obj[header] = (r[idx] ?? "").trim();
    });
    return obj;
  });
}

// ---------- Teams section ----------

async function renderTeams() {
  const container = document.getElementById("teamsContent");
  container.innerHTML = `<p class="status-message">Loading teams…</p>`;

  try {
    const teams = await fetchSheet(CONFIG.SHEET_URLS.teams);

    const ranked = teams
      .map((t) => ({
        name: t.TeamName,
        wins: Number(t.Wins) || 0,
        losses: Number(t.Losses) || 0,
      }))
      .sort((a, b) => b.wins - a.wins);

    if (ranked.length === 0) {
      container.innerHTML = `<p class="status-message">No teams found yet.</p>`;
      return;
    }

    const rowsHtml = ranked
      .map(
        (t, i) => `
        <li class="standings-row">
          <span class="standings-rank">${i + 1}</span>
          <span class="standings-name">${escapeHtml(t.name)}</span>
          <span class="standings-record">${t.wins}-${t.losses}</span>
        </li>`
      )
      .join("");

    container.innerHTML = `<ul class="standings-list">${rowsHtml}</ul>`;
  } catch (err) {
    console.error("Failed to load teams:", err);
    container.innerHTML = `<p class="status-message status-error">Couldn't load teams. Please try again later.</p>`;
  }
}

// ---------- Rosters section ----------

async function renderRosters() {
  const container = document.getElementById("rostersContent");
  container.innerHTML = `<p class="status-message">Loading rosters…</p>`;

  try {
    const [teams, players] = await Promise.all([
      fetchSheet(CONFIG.SHEET_URLS.teams),
      fetchSheet(CONFIG.SHEET_URLS.rosters),
    ]);

    const teamNamesById = new Map(teams.map((t) => [t.TeamID, t.TeamName]));

    const playersByTeamId = new Map();
    players.forEach((p) => {
      if (!playersByTeamId.has(p.TeamID)) playersByTeamId.set(p.TeamID, []);
      playersByTeamId.get(p.TeamID).push(p);
    });

    if (playersByTeamId.size === 0) {
      container.innerHTML = `<p class="status-message">No rosters found yet.</p>`;
      return;
    }

    const teamIds = Array.from(playersByTeamId.keys()).sort((a, b) => {
      const nameA = teamNamesById.get(a) || "";
      const nameB = teamNamesById.get(b) || "";
      return nameA.localeCompare(nameB);
    });

    const groupsHtml = teamIds
      .map((teamId) => {
        const teamName = teamNamesById.get(teamId) || "Unknown Team";
        const rosterRowsHtml = playersByTeamId
          .get(teamId)
          .map(
            (p) => `
            <li class="roster-row">
              <span class="roster-number">#${escapeHtml(p.Number)}</span>
              <span class="roster-name">${escapeHtml(p.Name)}</span>
              <span class="roster-position">${escapeHtml(p.Position)}</span>
            </li>`
          )
          .join("");

        return `
          <div class="roster-group">
            <h3 class="roster-team-name">${escapeHtml(teamName)}</h3>
            <ul class="roster-list">${rosterRowsHtml}</ul>
          </div>`;
      })
      .join("");

    container.innerHTML = groupsHtml;
  } catch (err) {
    console.error("Failed to load rosters:", err);
    container.innerHTML = `<p class="status-message status-error">Couldn't load rosters. Please try again later.</p>`;
  }
}

// ---------- Schedule section ----------

async function renderSchedule() {
  const container = document.getElementById("scheduleContent");
  container.innerHTML = `<p class="status-message">Loading schedule…</p>`;

  try {
    const [teams, games] = await Promise.all([
      fetchSheet(CONFIG.SHEET_URLS.teams),
      fetchSheet(CONFIG.SHEET_URLS.schedule),
    ]);

    const teamNamesById = new Map(teams.map((t) => [t.TeamID, t.TeamName]));

    if (games.length === 0) {
      container.innerHTML = `<p class="status-message">No games scheduled yet.</p>`;
      return;
    }

    const sorted = [...games].sort((a, b) => {
      if (a.Date !== b.Date) return a.Date.localeCompare(b.Date);
      return parseTimeToMinutes(a.Time) - parseTimeToMinutes(b.Time);
    });

    const rowsHtml = sorted
      .map((g) => {
        const homeName = teamNamesById.get(g.HomeTeamID) || "TBD";
        const awayName = teamNamesById.get(g.AwayTeamID) || "TBD";
        const isFinal = g.Status === "Final";

        const scoreHtml = isFinal
          ? `<span class="schedule-score">${escapeHtml(g.HomeScore)}&ndash;${escapeHtml(g.AwayScore)}</span>`
          : `<span class="schedule-time">${escapeHtml(g.Time)}</span>`;

        return `
          <li class="schedule-row">
            <div class="schedule-date">${formatDate(g.Date)}</div>
            <div class="schedule-matchup">
              <span class="schedule-team">${escapeHtml(homeName)}</span>
              <span class="schedule-vs">vs</span>
              <span class="schedule-team">${escapeHtml(awayName)}</span>
            </div>
            <div class="schedule-meta">
              ${scoreHtml}
              <span class="schedule-status schedule-status-${g.Status.toLowerCase()}">${escapeHtml(g.Status)}</span>
            </div>
          </li>`;
      })
      .join("");

    container.innerHTML = `<ul class="schedule-list">${rowsHtml}</ul>`;
  } catch (err) {
    console.error("Failed to load schedule:", err);
    container.innerHTML = `<p class="status-message status-error">Couldn't load schedule. Please try again later.</p>`;
  }
}

function parseTimeToMinutes(timeStr) {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec((timeStr || "").trim());
  if (!match) return 0;
  let [, hours, minutes, period] = match;
  hours = Number(hours) % 12;
  if (period.toUpperCase() === "PM") hours += 12;
  return hours * 60 + Number(minutes);
}

function formatDate(dateStr) {
  const date = new Date(`${dateStr}T00:00:00`);
  if (isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

// ---------- Player Stats section ----------

async function renderPlayerStats() {
  const container = document.getElementById("playerStatsContent");
  container.innerHTML = `<p class="status-message">Loading player stats…</p>`;

  try {
    const [teams, stats] = await Promise.all([
      fetchSheet(CONFIG.SHEET_URLS.teams),
      fetchSheet(CONFIG.SHEET_URLS.playerStats),
    ]);

    const teamNamesById = new Map(teams.map((t) => [t.TeamID, t.TeamName]));

    if (stats.length === 0) {
      container.innerHTML = `<p class="status-message">No player stats found yet.</p>`;
      return;
    }

    const ranked = stats
      .map((p) => ({
        name: p.Name,
        team: teamNamesById.get(p.TeamID) || "—",
        gp: Number(p.GamesPlayed) || 0,
        ppg: Number(p.PPG) || 0,
        rpg: Number(p.RPG) || 0,
        apg: Number(p.APG) || 0,
        spg: Number(p.SPG) || 0,
      }))
      .sort((a, b) => b.ppg - a.ppg);

    const rowsHtml = ranked
      .map(
        (p, i) => `
        <tr${i === 0 ? ' class="stats-highlight"' : ""}>
          <td class="stats-name col-text">${escapeHtml(p.name)}</td>
          <td class="col-text">${escapeHtml(p.team)}</td>
          <td>${p.gp}</td>
          <td>${p.ppg.toFixed(1)}</td>
          <td>${p.rpg.toFixed(1)}</td>
          <td>${p.apg.toFixed(1)}</td>
          <td>${p.spg.toFixed(1)}</td>
        </tr>`
      )
      .join("");

    container.innerHTML = `
      <div class="table-scroll">
        <table class="stats-table">
          <thead>
            <tr>
              <th class="col-text">Player</th>
              <th class="col-text">Team</th>
              <th>GP</th>
              <th>PPG</th>
              <th>RPG</th>
              <th>APG</th>
              <th>SPG</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>`;
  } catch (err) {
    console.error("Failed to load player stats:", err);
    container.innerHTML = `<p class="status-message status-error">Couldn't load player stats. Please try again later.</p>`;
  }
}

// ---------- Team Stats section ----------

async function renderTeamStats() {
  const container = document.getElementById("teamStatsContent");
  container.innerHTML = `<p class="status-message">Loading team stats…</p>`;

  try {
    const stats = await fetchSheet(CONFIG.SHEET_URLS.teamStats);

    if (stats.length === 0) {
      container.innerHTML = `<p class="status-message">No team stats found yet.</p>`;
      return;
    }

    const ranked = stats
      .map((t) => ({
        name: t.TeamName,
        ppg: Number(t.PPG) || 0,
        rpg: Number(t.RPG) || 0,
        apg: Number(t.APG) || 0,
        topg: Number(t.TOPG) || 0,
      }))
      .sort((a, b) => b.ppg - a.ppg);

    const rowsHtml = ranked
      .map(
        (t, i) => `
        <tr${i === 0 ? ' class="stats-highlight"' : ""}>
          <td class="stats-name col-text">${escapeHtml(t.name)}</td>
          <td>${t.ppg.toFixed(1)}</td>
          <td>${t.rpg.toFixed(1)}</td>
          <td>${t.apg.toFixed(1)}</td>
          <td>${t.topg.toFixed(1)}</td>
        </tr>`
      )
      .join("");

    container.innerHTML = `
      <div class="table-scroll">
        <table class="stats-table">
          <thead>
            <tr>
              <th class="col-text">Team</th>
              <th>PPG</th>
              <th>RPG</th>
              <th>APG</th>
              <th>TOPG</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>`;
  } catch (err) {
    console.error("Failed to load team stats:", err);
    container.innerHTML = `<p class="status-message status-error">Couldn't load team stats. Please try again later.</p>`;
  }
}

// ---------- Announcements section ----------

async function renderAnnouncements() {
  const container = document.getElementById("announcementsContent");
  container.innerHTML = `<p class="status-message">Loading announcements…</p>`;

  try {
    const posts = await fetchSheet(CONFIG.SHEET_URLS.announcements);

    if (posts.length === 0) {
      container.innerHTML = `<p class="status-message">No announcements yet.</p>`;
      return;
    }

    const sorted = [...posts].sort((a, b) => b.Date.localeCompare(a.Date));

    const postsHtml = sorted
      .map(
        (post) => `
        <article class="announcement-post">
          <div class="announcement-date">${formatDate(post.Date)}</div>
          <h3 class="announcement-title">${escapeHtml(post.Title)}</h3>
          <p class="announcement-body">${escapeHtml(post.Body).replace(/\n/g, "<br>")}</p>
        </article>`
      )
      .join("");

    container.innerHTML = postsHtml;
  } catch (err) {
    console.error("Failed to load announcements:", err);
    container.innerHTML = `<p class="status-message status-error">Couldn't load announcements. Please try again later.</p>`;
  }
}

// ---------- Photos section ----------

async function renderPhotos() {
  const container = document.getElementById("photosContent");
  container.innerHTML = `<p class="status-message">Loading photos…</p>`;

  try {
    const photos = await fetchSheet(CONFIG.SHEET_URLS.photos);

    if (photos.length === 0) {
      container.innerHTML = `<p class="status-message">No photos yet.</p>`;
      return;
    }

    const sorted = [...photos].sort((a, b) => b.Date.localeCompare(a.Date));

    const photosHtml = sorted
      .map(
        (photo) => `
        <figure class="photo-card">
          <div class="photo-frame">
            <img
              src="${escapeHtml(photo.URL)}"
              alt="${escapeHtml(photo.Caption)}"
              loading="lazy"
              onerror="this.parentElement.classList.add('photo-missing'); this.remove();"
            >
          </div>
          <figcaption class="photo-caption">${escapeHtml(photo.Caption)}</figcaption>
        </figure>`
      )
      .join("");

    container.innerHTML = `<div class="photo-grid">${photosHtml}</div>`;
  } catch (err) {
    console.error("Failed to load photos:", err);
    container.innerHTML = `<p class="status-message status-error">Couldn't load photos. Please try again later.</p>`;
  }
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
