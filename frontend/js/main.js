/**
 * Frontend entrypoint: picks the page controller from <body data-page="...">.
 *
 * Layers (each one only imports from the layers below it):
 *   1. pages/       page controllers: wire a screen together
 *   2. components/  reusable UI pieces (block editor, badges, cards…)
 *   3. services/    business logic and state, framework-agnostic
 *   4. api/         data access: backend HTTP calls, Supabase client
 *   (+ config/ and utils/ as shared support modules)
 */
import { initHomePage } from "./pages/home.page.js";

const pages = {
  home: initHomePage,
};

const pageName = document.body.dataset.page;
pages[pageName]?.();
