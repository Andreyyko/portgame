"use client";

import { useEffect } from "react";
import { requestPointerLock } from "@/lib/pointerLock";
import { runtime } from "@/lib/runtime";
import { useGameStore } from "@/store/gameStore";

const MOVEMENT_KEYS = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight",
]);

/** Bridges DOM input events into the mutable runtime used by the render loop. */
export function useGameControls() {
  useEffect(() => {
    const store = useGameStore;
    const input = runtime.input;

    const onKeyDown = (e: KeyboardEvent) => {
      const s = store.getState();
      if (MOVEMENT_KEYS.has(e.code)) {
        input.keys.add(e.code);
        if (s.phase === "game" && e.code.startsWith("Arrow")) e.preventDefault();
      }
      if (s.phase !== "game" || s.activeProjectId || e.repeat) return;
      if (e.code === "Escape") {
        e.preventDefault();
        if (s.paused) {
          // Mirror PauseMenu Resume — unlock alone is not enough.
          if (s.isTouch) s.setPaused(false);
          else requestPointerLock();
        } else {
          s.setPaused(true);
        }
        return;
      }
      if (s.paused) return;
      if (e.code === "KeyE" && s.nearShrine) s.openContact();
      if (e.code === "KeyH") s.setShowControls(!s.showControls);
      if (e.code === "KeyM") s.toggleSound();
    };
    const onKeyUp = (e: KeyboardEvent) => input.keys.delete(e.code);

    const onMouseMove = (e: MouseEvent) => {
      if (!document.pointerLockElement) return;
      // Ignore the occasional giant spike some browsers emit on lock.
      if (Math.abs(e.movementX) > 300 || Math.abs(e.movementY) > 300) return;
      input.lookX += e.movementX;
      input.lookY += e.movementY;
    };
    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 0 && document.pointerLockElement) input.drawHeld = true;
    };
    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) input.drawHeld = false;
    };
    const onLockChange = () => {
      const locked = !!document.pointerLockElement;
      if (!locked) input.drawHeld = false;
      store.getState().setPointerLocked(locked);
    };
    const onBlur = () => {
      input.keys.clear();
      input.drawHeld = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("blur", onBlur);
    document.addEventListener("pointerlockchange", onLockChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("pointerlockchange", onLockChange);
    };
  }, []);
}
