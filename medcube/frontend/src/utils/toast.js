// Lightweight global toast (snackbar) pub/sub — no provider needed.
const listeners = new Set();

export function showToast(message, type = 'error', duration = 4000) {
  const id = Date.now() + Math.random();
  listeners.forEach((fn) => fn({ id, message, type }));
  if (duration) {
    setTimeout(() => dismissToast(id), duration);
  }
  return id;
}

export function dismissToast(id) {
  listeners.forEach((fn) => fn({ id, dismiss: true }));
}

export function subscribeToast(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
