/** Frontend constants. Never put secrets here: public config comes from GET /api/config. */
export const API_BASE_URL = "/api";

export const APP_NAME = "KnitPurrCode";
export const PLATFORM_EMAIL_DOMAIN = "knitpurrcode.com";

/** Until the backend auth is wired, accounts and progress live in this browser only. */
export const DEMO_MODE = true;

export const STORAGE_KEYS = {
  theme: "kpc.theme",
  session: "kpc.session",
  db: "kpc.demo-db.v1",
  settings: "kpc.settings",
  tutorialSeen: "kpc.tutorial-seen",
  chat: "kpc.chat",
};

export const ROUTES = {
  home: "/",
  login: "/login.html",
  register: "/register.html",
  classrooms: "/classrooms.html",
  classroom: "/classroom.html",
  profile: "/profile.html",
  settings: "/settings.html",
};

export const DOWNLOAD = {
  manifestUrl: "/downloads/latest.json",
  windowsUrl: "/downloads/KnitPurrCode.exe",
};

const MASCOT_BASE = "/assets/img/mascot";

export const MASCOT = {
  normal: `${MASCOT_BASE}/michicode-normal.jpg`,
  thinking: `${MASCOT_BASE}/michicode-pensando.jpg`,
  sad: `${MASCOT_BASE}/michicode-triste.jpg`,
  angry: `${MASCOT_BASE}/michicode-enfadado.jpg`,
  face: {
    normal: `${MASCOT_BASE}/michicode-normal-face.jpg`,
    thinking: `${MASCOT_BASE}/michicode-pensando-face.jpg`,
    sad: `${MASCOT_BASE}/michicode-triste-face.jpg`,
    angry: `${MASCOT_BASE}/michicode-enfadado-face.jpg`,
  },
};

export const LOGO = {
  onLight: "/assets/img/brand/logo-dark-ink.png",
  onDark: "/assets/img/brand/logo-light-ink.png",
};
