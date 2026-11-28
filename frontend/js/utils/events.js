/** Tiny app-wide event bus (decouples components such as navbar, chatbot and tutorial). */
export const EVENTS = {
  tutorialStart: "kpc:tutorial-start",
  chatOpen: "kpc:chat-open",
};

export function emit(name, detail = {}) {
  document.dispatchEvent(new CustomEvent(name, { detail }));
}

export function on(name, handler) {
  const listener = (event) => handler(event.detail);
  document.addEventListener(name, listener);
  return () => document.removeEventListener(name, listener);
}
