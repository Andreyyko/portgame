export type Capabilities = {
  webgl: boolean;
  isTouch: boolean;
  reducedMotion: boolean;
  weakGpu: boolean;
  /** Skip the 3D world entirely — gallery-first experience. */
  force2D: boolean;
};

export function detectCapabilities(): Capabilities {
  let webgl = false;
  let probe: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  try {
    const c = document.createElement("canvas");
    probe = c.getContext("webgl2") || c.getContext("webgl");
    webgl = !!probe;
  } catch {
    webgl = false;
  } finally {
    // Free the probe context so iOS/Safari still have a slot for the real R3F canvas.
    try {
      probe?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      /* ignore */
    }
  }

  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const fine = window.matchMedia("(pointer: fine)").matches;
  const canHover = window.matchMedia("(hover: hover)").matches;
  const hasTouchPoints = navigator.maxTouchPoints > 0 || "ontouchstart" in window;
  // Prefer touch UI on phones/tablets. Only treat as desktop when a fine pointer
  // that can hover is the primary input (mouse/trackpad), even if the device also has touch.
  const isTouch =
    coarse ||
    (hasTouchPoints && !(fine && canHover)) ||
    (hasTouchPoints && window.innerWidth < 900);

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    ?.saveData;
  const weakGpu = cores <= 4 || memory <= 4 || !!saveData;

  // Keep 3D on phones by default — only force gallery when WebGL is missing or user
  // asked for reduced motion. Weak GPUs still get low quality + touch controls.
  const force2D = !webgl || reducedMotion;

  return { webgl, isTouch, reducedMotion, weakGpu, force2D };
}
