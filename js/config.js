// Data source config. Sheets are fetched through our own /api/sheet proxy
// (see api/sheet.js) rather than Google's CSV URLs directly — this avoids
// a Safari-specific CORS/redirect issue. See api/sheet.js for details.
const CONFIG = {
  SHEET_URLS: {
    teams: "/api/sheet?sheet=teams",
    rosters: "/api/sheet?sheet=rosters",
    playerStats: "/api/sheet?sheet=playerStats",
    teamStats: "/api/sheet?sheet=teamStats",
    schedule: "/api/sheet?sheet=schedule",
    announcements: "/api/sheet?sheet=announcements",
    photos: "/api/sheet?sheet=photos",
  },
};
