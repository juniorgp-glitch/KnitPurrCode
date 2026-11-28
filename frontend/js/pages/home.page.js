/** Layer 1 (pages): controller for the home screen. */
import { StatusBadge } from "../components/status-badge.js";
import { getServicesStatus } from "../services/system.service.js";

export async function initHomePage() {
  const container = document.getElementById("status");
  try {
    const services = await getServicesStatus();
    container.replaceChildren(...services.map(StatusBadge));
  } catch (error) {
    container.textContent = "Could not reach the server.";
    console.error(error);
  }
}
