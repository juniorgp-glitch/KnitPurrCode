/** localStorage/sessionStorage wrappers that never throw (private mode, quota, disabled storage). */

function safe(storageName) {
  try {
    const store = window[storageName];
    const probe = "__kpc_probe__";
    store.setItem(probe, probe);
    store.removeItem(probe);
    return store;
  } catch {
    return null;
  }
}

function createStore(storageName) {
  const memory = new Map();
  const store = safe(storageName);

  return {
    get(key, fallback = null) {
      try {
        const value = store ? store.getItem(key) : memory.get(key);
        return value == null ? fallback : JSON.parse(value);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      const serialized = JSON.stringify(value);
      try {
        if (store) store.setItem(key, serialized);
        else memory.set(key, serialized);
      } catch {
        memory.set(key, serialized);
      }
    },
    remove(key) {
      try {
        if (store) store.removeItem(key);
      } catch {
        /* ignore */
      }
      memory.delete(key);
    },
  };
}

export const local = createStore("localStorage");
export const session = createStore("sessionStorage");
