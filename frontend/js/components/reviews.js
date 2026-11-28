/**
 * Layer 2: reviews block for the landing page. Real reviews come from signed-in users (one per
 * account, editable); seeded examples are flagged `demo` and clearly labelled as such.
 */
import { ROUTES } from "../config/constants.js";
import { t } from "../i18n/index.js";
import { errorMessage, getCurrentUser, roleLabel } from "../services/auth.service.js";
import { deleteReview, listReviews, saveReview } from "../services/feedback.service.js";
import { html, qs, render } from "../utils/dom.js";
import { formatDate } from "../utils/text.js";
import { setAlert, withBusy } from "./form.js";
import { icon } from "./icons.js";
import { toast } from "./toast.js";

function Stars(rating, { label = true } = {}) {
  const full = Math.round(rating);
  return html`<span class="stars" ${label ? html`role="img" aria-label="${t("reviews.starsLabel", { rating: rating.toFixed?.(1) ?? rating })}"` : ""}>${[1, 2, 3, 4, 5].map((i) => html`<span class="stars__star ${i <= full ? "is-on" : ""}" aria-hidden="true">★</span>`)}</span>`;
}

function ReviewCard(r) {
  return html`<article class="card review ${r.demo ? "review--demo" : ""}">
    <header class="review__head">
      ${Stars(r.rating)}
      ${r.demo ? html`<span class="badge badge--warn">${t("reviews.demoBadge")}</span>` : ""}
    </header>
    <p class="review__text">${r.demo ? t("reviews.demoSample") : r.text}</p>
    <footer class="review__foot small muted">${r.demo ? t("reviews.demoAuthor") : html`${r.name} · ${roleLabel(r.role)}`} · ${formatDate(r.createdAt)}</footer>
  </article>`;
}

function Form(mine) {
  return html`<form class="card review-form" novalidate>
    <h3 class="h4">${mine ? t("reviews.editTitle") : t("reviews.formTitle")}</h3>
    <fieldset class="star-input">
      <legend class="label">${t("reviews.rating")}</legend>
      <div class="star-input__stars">${[5, 4, 3, 2, 1].map((n) => html`<input type="radio" id="star-${n}" name="rating" value="${n}" ${mine?.rating === n ? "checked" : ""}><label for="star-${n}" title="${t("reviews.starsLabel", { rating: n })}"><span aria-hidden="true">★</span><span class="sr-only">${t("reviews.starsLabel", { rating: n })}</span></label>`)}</div>
    </fieldset>
    <label class="label" for="review-text">${t("reviews.textLabel")}</label>
    <textarea class="input" id="review-text" name="text" rows="3" minlength="10" maxlength="600" placeholder="${t("reviews.placeholder")}">${mine?.text ?? ""}</textarea>
    <p class="form-alert form-alert--error" role="alert" data-alert></p>
    <div class="btn-row">
      <button type="submit" class="btn btn--primary">${icon("star")} ${mine ? t("reviews.update") : t("reviews.publish")}</button>
      ${mine ? html`<button type="button" class="btn btn--ghost" data-delete-review>${icon("trash")} ${t("reviews.delete")}</button>` : ""}
    </div>
  </form>`;
}

export async function mountReviews(container) {
  let data;
  try {
    data = await listReviews();
  } catch (error) {
    render(container, html`<p class="muted">${errorMessage(error)}</p>`);
    return;
  }
  const user = getCurrentUser();
  const mine = data.reviews.find((r) => r.mine) ?? null;
  const canReview = user && user.role !== "admin";

  render(
    container,
    html`<div class="reviews__summary card">
      ${data.count
        ? html`<strong class="reviews__avg">${data.average.toFixed(1)}</strong>${Stars(data.average)}<span class="muted small">${t("reviews.count", { count: data.count })}</span>`
        : html`<p class="muted">${t("reviews.noneYet")}</p>`}
      ${data.demoCount ? html`<p class="small muted reviews__demo-note">${icon("info")} ${t("reviews.demoNote")}</p>` : ""}
    </div>
    <div class="reviews__grid">${data.reviews.map(ReviewCard)}</div>
    ${canReview ? Form(mine) : html`<p class="reviews__cta">${t("reviews.loginCta")} <a href="${ROUTES.login}?next=${encodeURIComponent("/#resenas")}">${t("nav.login")}</a></p>`}`,
  );

  const form = qs(".review-form", container);
  if (!form) return;
  const alertEl = qs("[data-alert]", form);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const rating = Number(form.elements.rating.value);
    const text = form.elements.text.value.trim();
    if (!rating) return setAlert(alertEl, t("reviews.needRating"));
    if (text.length < 10) return setAlert(alertEl, t("validation.minChars", { min: 10 }));
    await withBusy(qs("button[type='submit']", form), t("common.saving"), async () => {
      try {
        await saveReview(rating, text);
        toast(t("reviews.saved"));
        mountReviews(container);
      } catch (error) {
        setAlert(alertEl, errorMessage(error));
      }
    });
    return undefined;
  });
  qs("[data-delete-review]", form)?.addEventListener("click", async () => {
    await deleteReview();
    toast(t("reviews.deleted"));
    mountReviews(container);
  });
}
