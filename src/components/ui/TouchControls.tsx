"use client";

import { useEffect, useRef, useState } from "react";
import { runtime } from "@/lib/runtime";
import { useGameStore } from "@/store/gameStore";

const STICK_RADIUS = 52;
const LOOK_SCALE = 1.2;

/**
 * Landscape mobile controls:
 * - Left: movement stick
 * - Right half (invisible): drag to look / aim
 * - Bottom-right button: hold to draw, release to shoot
 */
export function TouchControls() {
  const paused = useGameStore((s) => s.paused);
  const blocked = useGameStore((s) => s.inputBlocked);
  const inactive = paused || blocked;

  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [drawing, setDrawing] = useState(false);
  const [drawPower, setDrawPower] = useState(0);
  const stickOrigin = useRef<{ x: number; y: number } | null>(null);
  const stickId = useRef<number | null>(null);
  const lookId = useRef<number | null>(null);
  const shootId = useRef<number | null>(null);
  const lastLook = useRef({ x: 0, y: 0 });

  useEffect(
    () => () => {
      runtime.input.stickX = 0;
      runtime.input.stickY = 0;
      runtime.input.drawHeld = false;
    },
    [],
  );

  useEffect(() => {
    if (!drawing) return;
    let raf = 0;
    const tick = () => {
      setDrawPower(runtime.bow.draw);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [drawing]);

  const onStickDown = (e: React.PointerEvent) => {
    if (inactive) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    stickId.current = e.pointerId;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    stickOrigin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateStick(e.clientX, e.clientY);
  };

  const updateStick = (clientX: number, clientY: number) => {
    const origin = stickOrigin.current;
    if (!origin) return;
    let dx = clientX - origin.x;
    let dy = clientY - origin.y;
    const len = Math.hypot(dx, dy);
    if (len > STICK_RADIUS) {
      dx = (dx / len) * STICK_RADIUS;
      dy = (dy / len) * STICK_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    runtime.input.stickX = dx / STICK_RADIUS;
    runtime.input.stickY = -dy / STICK_RADIUS;
  };

  const onStickMove = (e: React.PointerEvent) => {
    if (e.pointerId !== stickId.current) return;
    e.preventDefault();
    updateStick(e.clientX, e.clientY);
  };

  const onStickUp = (e: React.PointerEvent) => {
    if (e.pointerId !== stickId.current) return;
    stickId.current = null;
    stickOrigin.current = null;
    setKnob({ x: 0, y: 0 });
    runtime.input.stickX = 0;
    runtime.input.stickY = 0;
  };

  const onLookDown = (e: React.PointerEvent) => {
    if (inactive) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    lookId.current = e.pointerId;
    lastLook.current = { x: e.clientX, y: e.clientY };
  };

  const onLookMove = (e: React.PointerEvent) => {
    if (e.pointerId !== lookId.current) return;
    e.preventDefault();
    runtime.input.lookX += (e.clientX - lastLook.current.x) * LOOK_SCALE;
    runtime.input.lookY += (e.clientY - lastLook.current.y) * LOOK_SCALE;
    lastLook.current = { x: e.clientX, y: e.clientY };
  };

  const onLookUp = (e: React.PointerEvent) => {
    if (e.pointerId !== lookId.current) return;
    lookId.current = null;
  };

  const onShootDown = (e: React.PointerEvent) => {
    if (inactive) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    shootId.current = e.pointerId;
    runtime.input.drawHeld = true;
    setDrawing(true);
  };

  const onShootUp = (e: React.PointerEvent) => {
    if (e.pointerId !== shootId.current) return;
    shootId.current = null;
    runtime.input.drawHeld = false;
    setDrawing(false);
    setDrawPower(0);
  };

  if (inactive) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[55] touch-none select-none">
      {/* Left movement stick */}
      <div
        className="pointer-events-auto absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] flex h-[6.75rem] w-[6.75rem] items-center justify-center rounded-full border border-gold-400/40 bg-black/35 backdrop-blur-md"
        onPointerDown={onStickDown}
        onPointerMove={onStickMove}
        onPointerUp={onStickUp}
        onPointerCancel={onStickUp}
      >
        <div className="absolute inset-2.5 rounded-full border border-mist-100/10" />
        <div
          className="absolute left-1/2 top-1/2 h-11 w-11 rounded-full border border-gold-300/80 bg-gold-500/30"
          style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
        />
      </div>

      {/* Invisible look zone: right half, but leave HUD (top) and BOW button free */}
      <div
        className="pointer-events-auto absolute bottom-[7.5rem] right-0 top-20 w-1/2"
        aria-label="Drag to look"
        onPointerDown={onLookDown}
        onPointerMove={onLookMove}
        onPointerUp={onLookUp}
        onPointerCancel={onLookUp}
      />

      {/* Dedicated bow button: hold to draw, release to shoot */}
      <button
        type="button"
        aria-label="Hold to draw, release to shoot"
        className={`pointer-events-auto absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-[max(1.25rem,env(safe-area-inset-right))] z-10 flex h-[5.5rem] w-[5.5rem] items-center justify-center rounded-full border backdrop-blur-md transition-[transform,background-color,border-color] ${
          drawing ? "scale-95 border-gold-300 bg-gold-500/35" : "border-gold-400/50 bg-black/40"
        }`}
        style={{
          boxShadow: drawing
            ? `0 0 0 ${2 + drawPower * 10}px rgba(236,217,164,${0.15 + drawPower * 0.35})`
            : undefined,
        }}
        onPointerDown={onShootDown}
        onPointerUp={onShootUp}
        onPointerCancel={onShootUp}
      >
        <span
          className="absolute inset-2 rounded-full border border-gold-300/25"
          style={{
            background: `conic-gradient(from -90deg, rgba(236,217,164,0.55) ${drawPower * 360}deg, transparent 0)`,
          }}
        />
        <span className="relative font-display text-[11px] tracking-[0.35em] text-gold-200">
          {drawing ? "HOLD" : "BOW"}
        </span>
      </button>
    </div>
  );
}
