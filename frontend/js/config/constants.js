/** Frontend constants. Never put secrets here: public config comes from GET /api/config. */
export const API_BASE_URL = "/api";

export const APP_NAME = "KnitPurrCode";
export const PLATFORM_EMAIL_DOMAIN = "knitpurrcode.com";

/** Accounts, submissions and progress live in Supabase; the course catalogue (classes, forum,
 * projects) is still demo content kept in this browser. */
export const DEMO_MODE = true;

export const STORAGE_KEYS = {
  theme: "kpc.theme",
  locale: "kpc.locale",
  session: "kpc.session",
  db: "kpc.demo-db.v3",
  settings: "kpc.settings",
  tutorialSeen: "kpc.tutorial-seen",
  chat: "kpc.chat",
  tutorChat: "kpc.tutor-chat",
  workspace: "kpc.workspace",
  drafts: "kpc.draft",
};

export const ROUTES = {
  home: "/",
  login: "/login.html",
  register: "/register.html",
  classrooms: "/classrooms.html",
  classroom: "/classroom.html",
  profile: "/profile.html",
  settings: "/settings.html",
  solve: "/solve.html",
  admin: "/admin.html",
  shop: "/shop.html",
  tutorial: "/tutorial.html",
};

export const DOWNLOAD = {
  manifestUrl: "/downloads/latest.json",
  windowsUrl: "/downloads/KnitPurrCode.exe",
};

const MASCOT_BASE = "/assets/img/mascot";

/** Transparent cutouts of the original MichiCode artwork (background removed). */
export const MASCOT = {
  normal: `${MASCOT_BASE}/michicode-normal.webp`,
  thinking: `${MASCOT_BASE}/michicode-pensando.webp`,
  sad: `${MASCOT_BASE}/michicode-triste.webp`,
  angry: `${MASCOT_BASE}/michicode-enfadado.webp`,
  compiling: `${MASCOT_BASE}/michicode-compilando.webp`,
  success: `${MASCOT_BASE}/michicode-exito.webp`,
  fail: `${MASCOT_BASE}/michicode-fallo.webp`,
  loop: `${MASCOT_BASE}/michicode-bucle.webp`,
  face: {
    normal: `${MASCOT_BASE}/michicode-normal-face.webp`,
    thinking: `${MASCOT_BASE}/michicode-pensando-face.webp`,
    sad: `${MASCOT_BASE}/michicode-triste-face.webp`,
    angry: `${MASCOT_BASE}/michicode-enfadado-face.webp`,
  },
};

/** Course colour themes (yarn colours) used by covers, calendar dots and project cards. */
export const YARN_COLORS = ["sky", "mint", "teal", "green", "sand", "peach"];

export const LOGO = {
  onLight: "/assets/img/brand/logo-dark-ink.png",
  onDark: "/assets/img/brand/logo-light-ink.png",
};
