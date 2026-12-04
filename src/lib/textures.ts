import * as THREE from "three";
import { createRng, fbm } from "./noise";

const cache = new Map<string, THREE.Texture>();

function canvas(size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return [c, c.getContext("2d")!] as const;
}

/** Always sRGB. Never use NoColorSpace — it crashes Three ColorManagement. */
function finish(c: HTMLCanvasElement, repeat = 1) {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Height/bump maps stay in linear space. */
function finishBump(c: HTMLCanvasElement, repeat = 1) {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 2;
  tex.needsUpdate = true;
  return tex;
}

function cached(key: string, make: () => THREE.Texture) {
  let t = cache.get(key);
  if (!t) {
    t = make();
    cache.set(key, t);
  }
  return t;
}

/** Build a cheap bump map from RGB luminance — same 256² budget, big visual gain. */
function bumpFromRgb(src: ImageData, contrast = 1.35) {
  const size = src.width;
  const [c, ctx] = canvas(size);
  const out = ctx.createImageData(size, size);
  for (let i = 0; i < src.data.length; i += 4) {
    const y = (src.data[i] * 0.3 + src.data[i + 1] * 0.59 + src.data[i + 2] * 0.11) / 255;
    const v = Math.min(255, Math.max(0, ((y - 0.5) * contrast + 0.5) * 255)) | 0;
    out.data[i] = out.data[i + 1] = out.data[i + 2] = v;
    out.data[i + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  return c;
}

export function clearTextureCache() {
  cache.forEach((t) => t.dispose());
  cache.clear();
}

export function stoneTexture() {
  return cached("stone-v4", () => {
    const size = 256;
    const [c, ctx] = canvas(size);
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const n =
          fbm(u * 5, v * 5, 4) * 0.45 +
          fbm(u * 18, v * 18, 3) * 0.28 +
          fbm(u * 48, v * 48, 2) * 0.14 +
          Math.random() * 0.08;
        const moss = Math.max(0, fbm(u * 3.2 + 10, v * 3.2, 3) - 0.18) * 1.5;
        const pit = Math.max(0, 0.55 - fbm(u * 22 + 3, v * 22, 2)) * 0.35;
        const base = 0.48 + n * 0.42 - pit;
        const i = (y * size + x) * 4;
        img.data[i] = Math.min(255, base * 150 - moss * 28) | 0;
        img.data[i + 1] = Math.min(255, base * 142 + moss * 28) | 0;
        img.data[i + 2] = Math.min(255, base * 128 - moss * 22) | 0;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const rng = createRng(7);
    ctx.strokeStyle = "rgba(18,16,12,0.5)";
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 22; k++) {
      ctx.beginPath();
      let px = rng() * size;
      let py = rng() * size;
      ctx.moveTo(px, py);
      for (let s = 0; s < 7; s++) {
        px += (rng() - 0.5) * 36;
        py += (rng() - 0.5) * 36;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    // Soft mineral flecks
    for (let k = 0; k < 80; k++) {
      ctx.fillStyle = `rgba(230,220,190,${0.08 + rng() * 0.12})`;
      ctx.fillRect(rng() * size, rng() * size, 1 + rng() * 2, 1 + rng() * 2);
    }
    return finish(c);
  });
}

export function stoneBumpTexture() {
  return cached("stone-bump-v4", () => {
    // Reuse albedo generation path once — sample from cached color tex pixels via redraw.
    // Lightweight: rebuild height-only at 256.
    const size = 256;
    const [c, ctx] = canvas(size);
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const h =
          fbm(u * 5, v * 5, 4) * 0.5 +
          fbm(u * 18, v * 18, 3) * 0.3 +
          fbm(u * 48, v * 48, 2) * 0.2;
        const pit = Math.max(0, 0.55 - fbm(u * 22 + 3, v * 22, 2)) * 0.4;
        const v8 = Math.min(255, Math.max(0, (h - pit) * 255)) | 0;
        const i = (y * size + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v8;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return finishBump(c);
  });
}

export function woodTexture() {
  return cached("wood-v4", () => {
    const size = 256;
    const [c, ctx] = canvas(size);
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const warp = fbm(u * 2.5, v * 10, 3) * 5.5;
        const grain = Math.sin((u * 36 + warp) * Math.PI) * 0.5 + 0.5;
        const pore = fbm(u * 40, v * 90, 2);
        const ring = Math.sin((v * 8 + fbm(u * 4, v * 2, 2) * 2) * Math.PI) * 0.08;
        const n = fbm(u * 10, v * 28, 3) * 0.22;
        const b = 0.5 + grain * 0.38 + n + ring - pore * 0.12;
        const i = (y * size + x) * 4;
        img.data[i] = Math.min(255, b * 158) | 0;
        img.data[i + 1] = Math.min(255, b * 100) | 0;
        img.data[i + 2] = Math.min(255, b * 58) | 0;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return finish(c);
  });
}

export function woodBumpTexture() {
  return cached("wood-bump-v4", () => {
    const albedo = woodTexture() as THREE.CanvasTexture;
    const img = albedo.image as HTMLCanvasElement;
    const ctx = img.getContext("2d")!;
    const data = ctx.getImageData(0, 0, img.width, img.height);
    return finishBump(bumpFromRgb(data, 1.5));
  });
}

export function barkTexture() {
  return cached("bark-v4", () => {
    const size = 256;
    const [c, ctx] = canvas(size);
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const ridges = Math.abs(Math.sin((u * 14 + fbm(u * 2, v * 6, 2) * 2.4) * Math.PI));
        const crack = Math.max(0, fbm(u * 30, v * 8, 2) - 0.62) * 2;
        const b = 0.28 + ridges * 0.52 + fbm(u * 22, v * 22, 2) * 0.22 - crack * 0.35;
        const i = (y * size + x) * 4;
        img.data[i] = Math.min(255, b * 118) | 0;
        img.data[i + 1] = Math.min(255, b * 86) | 0;
        img.data[i + 2] = Math.min(255, b * 60) | 0;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return finish(c);
  });
}

export function barkBumpTexture() {
  return cached("bark-bump-v4", () => {
    const albedo = barkTexture() as THREE.CanvasTexture;
    const img = albedo.image as HTMLCanvasElement;
    const ctx = img.getContext("2d")!;
    const data = ctx.getImageData(0, 0, img.width, img.height);
    return finishBump(bumpFromRgb(data, 1.7));
  });
}

export function groundDetailTexture() {
  return cached("ground-v4", () => {
    const size = 256;
    const [c, ctx] = canvas(size);
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const n = fbm(u * 12, v * 12, 4);
        const mid = fbm(u * 28, v * 28, 2);
        const clumps = fbm(u * 4, v * 4, 3);
        const speck = Math.random();
        let b = 0.42 + n * 0.4 + mid * 0.15 + clumps * 0.18;
        if (speck > 0.975) b += 0.28;
        if (speck < 0.025) b -= 0.22;
        const i = (y * size + x) * 4;
        const g = Math.min(255, Math.max(0, b * 255));
        img.data[i] = g * 0.9;
        img.data[i + 1] = g;
        img.data[i + 2] = g * 0.76;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return finish(c, 22);
  });
}

export function groundBumpTexture() {
  return cached("ground-bump-v4", () => {
    const albedo = groundDetailTexture() as THREE.CanvasTexture;
    const img = albedo.image as HTMLCanvasElement;
    const ctx = img.getContext("2d")!;
    const data = ctx.getImageData(0, 0, img.width, img.height);
    const bump = finishBump(bumpFromRgb(data, 1.4), 22);
    return bump;
  });
}

export function targetFaceTexture(accent: string) {
  return cached(`face-v4-${accent}`, () => {
    const size = 512;
    const [c, ctx] = canvas(size);
    const cx = size / 2;
    const rings = ["#e8dcc0", "#2a2622", "#3f5a4a", "#8c2f24", accent];
    const step = cx / rings.length;
    rings.forEach((col, i) => {
      ctx.beginPath();
      ctx.arc(cx, cx, cx - i * step, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    });
    const rng = createRng(11);
    for (let k = 0; k < 3200; k++) {
      const a = rng() * Math.PI * 2;
      const r = rng() * cx;
      const x = cx + Math.cos(a) * r;
      const y = cx + Math.sin(a) * r;
      ctx.strokeStyle = `rgba(${rng() > 0.5 ? "255,240,200" : "30,20,10"},${0.05 + rng() * 0.09})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const l = 4 + rng() * 10;
      ctx.lineTo(x + Math.cos(a + 1.5) * l, y + Math.sin(a + 1.5) * l);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(20,15,10,0.55)";
    ctx.lineWidth = 3;
    for (let i = 0; i < rings.length; i++) {
      ctx.beginPath();
      ctx.arc(cx, cx, cx - i * step, 0, Math.PI * 2);
      ctx.stroke();
    }
    const tex = finish(c);
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  });
}

const GLYPHS = ["ᚠ", "ᚢ", "ᚦ", "ᚨ", "ᚱ", "ᚲ", "ᚷ", "ᚹ", "ᚺ", "ᚾ", "ᛁ", "ᛃ", "ᛇ", "ᛈ", "ᛉ", "ᛊ", "ᛏ", "ᛒ", "ᛖ", "ᛗ", "ᛚ", "ᛜ", "ᛞ", "ᛟ"];

export function runeCircleTexture() {
  return cached("runes-v4", () => {
    const size = 512;
    const [c, ctx] = canvas(size);
    const cx = size / 2;
    ctx.strokeStyle = "white";
    ctx.fillStyle = "white";
    ctx.lineWidth = 3;
    [0.96, 0.8, 0.5].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, cx, cx * r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.font = `${size * 0.07}px serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const count = 18;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * cx * 0.88, cx + Math.sin(a) * cx * 0.88);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText(GLYPHS[i % GLYPHS.length], 0, 0);
      ctx.restore();
    }
    ctx.lineWidth = 2;
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * Math.PI * 2 + k * (Math.PI / 6);
        const x = cx + Math.cos(a) * cx * 0.5;
        const y = cx + Math.sin(a) * cx * 0.5;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cx, cx * 0.12, 0, Math.PI * 2);
    ctx.stroke();
    const tex = finish(c);
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  });
}

export function glowTexture() {
  return cached("glow-v4", () => {
    const size = 128;
    const [c, ctx] = canvas(size);
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = finish(c);
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  });
}
