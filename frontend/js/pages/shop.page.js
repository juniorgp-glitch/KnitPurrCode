/**
 * Layer 1 (pages): Achievements and shop. Achievements are grouped by difficulty (Easy → Hacker),
 * special ones and fun ones; each gives paw-print coins, the only currency, which buy cosmetics
 * for your name (colour / effect, title) and your avatar (frame).
 */
import { Coins, PawCoin } from "../components/paw-coin.js";
import { InlineLoader } from "../components/yarn-loader.js";
import { toast } from "../components/toast.js";
import { Avatar } from "../components/ui.js";
import { UserName } from "../components/user-name.js";
import * as rewardsApi from "../api/rewards.api.js";
import { t } from "../i18n/index.js";
import { errorMessage, getCurrentUser, refreshUser, requireAuth } from "../services/auth.service.js";
import { html, qs, render } from "../utils/dom.js";

const ICONS = {
  level_1: "🧶", level_2: "🐾", level_3: "🎀", level_4: "🔥", level_5: "🏅", level_6: "⌨",
  hacker: "💻", flawless: "✦", comeback: "🔁", five_versions: "🗂", polyglot: "🌍", first_try: "🎯",
  login: "🚪", tutorial: "🎓", first_run: "▶", first_knot: "🪢", hint: "💡", chatty: "💬", night_owl: "🦉", shopper: "🛍",
};
const GROUPS = ["level", "special", "fun"];
const SLOTS = ["name", "title", "frame"];

export async function initShopPage() {
  if (!requireAuth()) return;
  const content = qs("#app-content");
  render(content, html`<div class="container">${InlineLoader()}</div>`);
  let data;
  try {
    data = await rewardsApi.myRewards();
  } catch (error) {
    render(content, html`<div class="container"><p class="form-alert form-alert--error is-visible">${errorMessage(error)}</p></div>`);
    return;
  }

  function paint() {
    const user = { ...getCurrentUser(), cosmetics: data.cosmetics };
    const done = data.achievements.filter((a) => a.unlocked).length;
    render(
      content,
      html`<div class="container shop">
        <section class="card shop-wallet">
          <div class="shop-wallet__me">${Avatar(user, { size: "lg" })}<div><span class="small muted">${t("shop.preview")}</span><strong class="shop-wallet__name">${UserName(user.name, user.displayBadge, { cosmetics: data.cosmetics })}</strong></div></div>
          <div class="shop-wallet__coins"><span class="small muted">${t("shop.balance")}</span>${Coins(data.coins, "2rem")}</div>
          <p class="small muted shop-wallet__how">${PawCoin()} ${t("shop.how", { done, total: data.achievements.length, earned: data.earned })}</p>
        </section>

        <h2 class="h3">${t("shop.achievementsTitle")}</h2>
        ${GROUPS.map((group) => html`<section class="shop-group">
          <h3 class="h5 shop-group__title">${t(`shop.groups.${group}`)}</h3>
          <div class="ach-grid">
            ${data.achievements.filter((a) => a.group === group).map((a) => html`<article class="ach ${a.unlocked ? "is-unlocked" : ""}">
              <span class="ach__icon" aria-hidden="true">${a.unlocked ? ICONS[a.key] ?? "★" : "🔒"}</span>
              <div class="ach__body"><strong>${t(`shop.ach.${a.key}.name`)}</strong><span class="small muted">${t(`shop.ach.${a.key}.how`)}</span></div>
              <span class="ach__reward">${Coins(`+${a.coins}`)}</span>
            </article>`)}
          </div>
        </section>`)}

        <h2 class="h3">${t("shop.title")}</h2>
        <p class="muted">${t("shop.text")}</p>
        ${SLOTS.map((slot) => html`<section class="shop-group">
          <h3 class="h5 shop-group__title">${t(`shop.slots.${slot}`)}</h3>
          <div class="shop-grid">
            ${data.shop.filter((i) => i.slot === slot).map((i) => html`<article class="shop-item ${i.equipped ? "is-equipped" : ""}">
              <div class="shop-item__preview">${Preview(i, user)}</div>
              <strong>${t(`shop.items.${i.item}`)}</strong>
              ${i.owned
                ? html`<button type="button" class="btn ${i.equipped ? "btn--outline" : "btn--primary"} btn--sm" data-equip="${i.item}" data-slot="${slot}">${i.equipped ? t("shop.unequip") : t("shop.equip")}</button>`
                : html`<button type="button" class="btn btn--accent btn--sm" data-buy="${i.item}" ${data.coins < i.price ? "disabled" : ""}>${t("shop.buy")} · ${Coins(i.price)}</button>`}
            </article>`)}
          </div>
        </section>`)}
      </div>`,
    );
  }

  const Preview = (i, user) => {
    if (i.slot === "frame") return Avatar({ ...user, cosmetics: { frame: i.item } }, { size: "md" });
    if (i.slot === "title") return UserName(user.name.split(" ")[0], "none", { cosmetics: { title: i.item } });
    return UserName(user.name.split(" ")[0], "none", { cosmetics: { name: i.item } });
  };

  content.addEventListener("click", async (event) => {
    const buyBtn = event.target.closest("[data-buy]");
    const equipBtn = event.target.closest("[data-equip]");
    try {
      if (buyBtn) {
        buyBtn.disabled = true;
        data = await rewardsApi.buy(buyBtn.dataset.buy);
        toast(t("shop.bought", { item: t(`shop.items.${buyBtn.dataset.buy}`) }));
      } else if (equipBtn) {
        const item = equipBtn.dataset.equip;
        const on = data.cosmetics[equipBtn.dataset.slot] !== item;
        data = await rewardsApi.equip(equipBtn.dataset.slot, on ? item : null);
      } else return;
      await refreshUser().catch(() => {});
      paint();
    } catch (error) {
      toast(errorMessage(error), { type: "error" });
      paint();
    }
  });

  paint();
}
