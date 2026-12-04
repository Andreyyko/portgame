import * as THREE from "three";

const cache = new Map<string, THREE.CanvasTexture>();

function canvas(size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return [c, c.getContext("2d")!] as const;
}

function finish(c: HTMLCanvasElement) {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Stylized brand marks drawn on canvas — no external assets. */
export function skillLogoTexture(name: string) {
  const key = `logo-${name}`;
  let tex = cache.get(key);
  if (tex) return tex;

  const size = 256;
  const [c, ctx] = canvas(size);
  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const drawLabel = (text: string, color: string, bg?: string, round = 28) => {
    if (bg) {
      ctx.fillStyle = bg;
      roundRect(ctx, 28, 28, size - 56, size - 56, round);
      ctx.fill();
    }
    ctx.fillStyle = color;
    ctx.font = `bold ${text.length > 3 ? 64 : 92}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, cx, cy + 4);
  };

  switch (name) {
    case "TypeScript":
      drawLabel("TS", "#fff", "#3178c6", 36);
      break;
    case "JavaScript":
      ctx.fillStyle = "#f7df1e";
      roundRect(ctx, 28, 28, size - 56, size - 56, 20);
      ctx.fill();
      ctx.fillStyle = "#111";
      ctx.font = "bold 92px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("JS", cx + 8, cy + 14);
      break;
    case "React": {
      ctx.strokeStyle = "#61dafb";
      ctx.lineWidth = 10;
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.ellipse(0, 0, 88, 34, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = "#61dafb";
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "Next.js":
      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(cx, cy, 92, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 110px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("N", cx, cy + 6);
      break;
    case "Node.js": {
      ctx.fillStyle = "#3c873a";
      hexagon(ctx, cx, cy, 96);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 54px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("node", cx, cy + 4);
      break;
    }
    case "NestJS":
      ctx.fillStyle = "#e0234e";
      ctx.beginPath();
      ctx.moveTo(cx, 36);
      ctx.bezierCurveTo(200, 40, 220, 120, cx, 220);
      ctx.bezierCurveTo(36, 120, 56, 40, cx, 36);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 78px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("N", cx, cy + 8);
      break;
    case "Express.js":
      drawLabel("ex", "#eee", "#222", 24);
      break;
    case "REST APIs":
      ctx.strokeStyle = "#d9bd7a";
      ctx.lineWidth = 8;
      ctx.strokeRect(48, 72, 160, 112);
      ctx.fillStyle = "#d9bd7a";
      ctx.font = "bold 48px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("{ / }", cx, cy);
      break;
    case "PostgreSQL":
      ctx.fillStyle = "#336791";
      ctx.beginPath();
      ctx.ellipse(cx, cy + 10, 70, 86, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 72px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Pg", cx, cy + 8);
      break;
    case "MongoDB": {
      ctx.fillStyle = "#10aa50";
      ctx.beginPath();
      ctx.moveTo(cx, 40);
      ctx.bezierCurveTo(170, 70, 190, 150, cx, 220);
      ctx.bezierCurveTo(66, 150, 86, 70, cx, 40);
      ctx.fill();
      ctx.fillStyle = "#0b3d1e";
      ctx.fillRect(cx - 4, 70, 8, 120);
      break;
    }
    case "Docker":
      ctx.fillStyle = "#2496ed";
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 3; col++) {
          ctx.fillRect(70 + col * 40, 100 + row * 36, 32, 28);
        }
      }
      ctx.fillRect(110, 64, 32, 28);
      ctx.beginPath();
      ctx.ellipse(cx + 20, 190, 90, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "Git": {
      ctx.strokeStyle = "#f05033";
      ctx.fillStyle = "#f05033";
      ctx.lineWidth = 14;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(80, 200);
      ctx.lineTo(128, 80);
      ctx.lineTo(176, 200);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(80, 200, 18, 0, Math.PI * 2);
      ctx.arc(128, 80, 18, 0, Math.PI * 2);
      ctx.arc(176, 200, 18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default:
      drawLabel(name.slice(0, 2).toUpperCase(), "#ecd9a4", "#1d2e22", 28);
  }

  tex = finish(c);
  cache.set(key, tex);
  return tex;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hexagon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}
