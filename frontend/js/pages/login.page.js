/** Layer 1 (pages): sign in. */
import { bindValidation, setAlert, wirePasswordToggles, withBusy } from "../components/form.js";
import { toast } from "../components/toast.js";
import { icon } from "../components/icons.js";
import { hideLoadingScreen, showLoadingScreen } from "../components/yarn-loader.js";
import { Avatar } from "../components/ui.js";
import { tutorialComplete } from "../api/rewards.api.js";
import { t } from "../i18n/index.js";
import { errorMessage, getCurrentUser, homeFor, login, safeNextUrl } from "../services/auth.service.js";
import { html, qs, render } from "../utils/dom.js";
import { platformEmail, required } from "../utils/validation.js";

const DEMO_ACCOUNTS = [
  { name: "Aina Costa Ribas", email: "aina.costa@knitpurrcode.com", roleKey: "login.demoStudent", center: "Escola Teixidors del Codi" },
  { name: "Marta Vidal Puig", email: "marta.vidal@knitpurrcode.com", roleKey: "login.demoTeacher", center: "Escola Teixidors del Codi" },
  { name: "Núria Soler Vidal", email: "nuria.soler@knitpurrcode.com", roleKey: "login.demoTeacher", center: "Escola Teixidors del Codi" },
  { name: "Pol Roca Font", email: "pol.roca@knitpurrcode.com", roleKey: "login.demoStudent", center: "Escola Teixidors del Codi" },
  { name: "Laura Ferrer Soler", email: "laura.ferrer@knitpurrcode.com", roleKey: "login.demoTeacher", center: "Acadèmia Cabdell" },
  { name: "Técnico de soporte", email: "tecnico@knitpurrcode.com", roleKey: "login.demoTech", center: "KnitPurrCode" },
];
const DEMO_PASSWORD = "Demo1234";

export function initLoginPage() {
  if (getCurrentUser()) {
    location.replace(safeNextUrl(homeFor(getCurrentUser())));
    return;
  }

  const form = qs("#login-form");
  const alertEl = qs("#login-alert");
  const submit = qs("button[type='submit']", form);
  wirePasswordToggles(form);

  const validation = bindValidation(form, {
    email: platformEmail,
    password: (v) => required(v, t("login.password")),
  });

  let signingIn = false;
  async function doLogin(email, password, demoButton = null) {
    if (signingIn) return; // a second click while the first one is on its way does nothing
    signingIn = true;
    setAlert(alertEl, "");
    // Immediate feedback on the very first click: the button and the yarn loading screen
    demoButton?.classList.add("is-loading");
    demoButton?.setAttribute("aria-busy", "true");
    showLoadingScreen(t("login.entering"));
    await withBusy(submit, t("login.entering"), async () => {
      try {
        const user = await login(email, password);
        // Coming from the "Run a test" tutorial: it counts as completed now that there is an account
        if (new URLSearchParams(location.search).get("tutorial") === "done") await tutorialComplete().catch(() => {});
        toast(t("login.welcome", { name: user.name.split(" ")[0] }));
        location.assign(safeNextUrl(homeFor(user)));
      } catch (error) {
        signingIn = false;
        hideLoadingScreen(0);
        demoButton?.classList.remove("is-loading");
        demoButton?.removeAttribute("aria-busy");
        setAlert(alertEl, errorMessage(error));
        qs("#login-password").select();
      }
    });
  }
  // Wake the server up while the user picks an account (avoids a slow first sign-in)
  fetch("/api/health", { cache: "no-store" })
    .then((r) => r.text())
    .catch(() => {});

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!validation.validateAll()) return;
    const { email, password } = validation.values();
    doLogin(email, password);
  });

  const list = qs("#demo-accounts");
  render(
    list,
    html`${DEMO_ACCOUNTS.map(
      (a) => html`<button type="button" class="demo-account ${a.live ? "demo-account--live" : ""}" data-email="${a.email}">
        ${Avatar(a)}
        <div><strong>${a.name}</strong><span>${t(a.roleKey)} · ${a.center}</span></div>
      </button>`,
    )}
    <div class="live-pair" data-tour="live-pair">
      <strong>${icon("live")} ${t("login.livePairTitle")}</strong>
      <p>${t("login.livePairText")}</p>
      <p class="small muted">${t("login.historyText")}</p>
    </div>`,
  );

  list.addEventListener("click", (event) => {
    const button = event.target.closest(".demo-account");
    if (!button) return;
    form.elements.email.value = button.dataset.email;
    form.elements.password.value = DEMO_PASSWORD;
    validation.validateAll();
    doLogin(button.dataset.email, DEMO_PASSWORD, button);
  });

  if (new URLSearchParams(location.search).get("next")) setAlert(qs("#login-info"), t("login.continue"));
}
