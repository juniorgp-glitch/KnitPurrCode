/** Layer 4 (data access): achievements, paw coins and the cosmetics shop. */
import { apiGet, apiPost } from "./http-client.js";

export const myRewards = () => apiGet("/me/rewards");
export const buy = (item) => apiPost("/shop/buy", { item });
export const equip = (slot, item) => apiPost("/shop/equip", { slot, item });
export const tutorialComplete = () => apiPost("/me/tutorial-complete", {});
