export function requestPointerLock() {
  const el = document.querySelector<HTMLCanvasElement>("#world canvas");
  if (!el || document.pointerLockElement === el) return;
  try {
    const result = el.requestPointerLock() as unknown as Promise<void> | undefined;
    result?.catch?.(() => {
      /* Browsers throttle re-locking right after Esc; the pause menu handles retry. */
    });
  } catch {
    /* noop */
  }
}

export function exitPointerLock() {
  if (document.pointerLockElement) document.exitPointerLock();
}
