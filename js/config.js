// Google Sheets data source config — filled in once the sheet is published.
// Each key will hold the published CSV URL for that sheet tab.
const CONFIG = {
  SHEET_URLS: {
    teams: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRwsL2x3Uh6m9Pef8a11MLg2vckANYtYInZsBZNcycfoJdZypAy0Y9Tgrg5XPgX_9qpctmC11n6PMoT/pub?gid=0&single=true&output=csv",
    rosters: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRwsL2x3Uh6m9Pef8a11MLg2vckANYtYInZsBZNcycfoJdZypAy0Y9Tgrg5XPgX_9qpctmC11n6PMoT/pub?gid=1338054485&single=true&output=csv",
    playerStats: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRwsL2x3Uh6m9Pef8a11MLg2vckANYtYInZsBZNcycfoJdZypAy0Y9Tgrg5XPgX_9qpctmC11n6PMoT/pub?gid=1236138217&single=true&output=csv",
    teamStats: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRwsL2x3Uh6m9Pef8a11MLg2vckANYtYInZsBZNcycfoJdZypAy0Y9Tgrg5XPgX_9qpctmC11n6PMoT/pub?gid=929087084&single=true&output=csv",
    schedule: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRwsL2x3Uh6m9Pef8a11MLg2vckANYtYInZsBZNcycfoJdZypAy0Y9Tgrg5XPgX_9qpctmC11n6PMoT/pub?gid=1169690604&single=true&output=csv",
    announcements: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRwsL2x3Uh6m9Pef8a11MLg2vckANYtYInZsBZNcycfoJdZypAy0Y9Tgrg5XPgX_9qpctmC11n6PMoT/pub?gid=558387711&single=true&output=csv",
    photos: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRwsL2x3Uh6m9Pef8a11MLg2vckANYtYInZsBZNcycfoJdZypAy0Y9Tgrg5XPgX_9qpctmC11n6PMoT/pub?gid=1960270515&single=true&output=csv",
  },
};
