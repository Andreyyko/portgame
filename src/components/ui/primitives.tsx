"use client";

import { motion, type HTMLMotionProps } from "motion/react";
import type { ReactNode } from "react";
import { sound } from "@/lib/audio";

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

type ButtonProps = Omit<HTMLMotionProps<"button">, "children"> & {
  variant?: "primary" | "ghost";
  children: ReactNode;
};

function buttonClass(variant: "primary" | "ghost", className: string) {
  const base =
    "group relative inline-flex items-center justify-center gap-3 overflow-hidden px-7 py-3.5 font-display text-[13px] tracking-[0.28em] uppercase transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/70 disabled:opacity-40";
  const styles =
    variant === "primary"
      ? "border border-gold-400/60 bg-gold-500/10 text-gold-300 hover:bg-gold-500/20 hover:text-mist-50"
      : "border border-mist-100/15 bg-black/20 text-mist-300 hover:border-mist-100/35 hover:text-mist-50";
  return `${base} ${styles} ${className}`;
}

function ButtonChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-gold-300/15 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
      <Corner className="left-0 top-0" />
      <Corner className="right-0 top-0 rotate-90" />
      <Corner className="bottom-0 right-0 rotate-180" />
      <Corner className="bottom-0 left-0 -rotate-90" />
      <span className="relative inline-flex items-center gap-3">{children}</span>
    </>
  );
}

export function GameButton({ variant = "primary", children, className = "", onClick, ...rest }: ButtonProps) {
  return (
    <motion.button
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.98 }}
      onMouseEnter={() => sound.playUi("hover")}
      onClick={(e) => {
        sound.playUi("click");
        onClick?.(e);
      }}
      className={buttonClass(variant, className)}
      {...rest}
    >
      <ButtonChrome>{children}</ButtonChrome>
    </motion.button>
  );
}

type LinkProps = Omit<HTMLMotionProps<"a">, "children"> & {
  variant?: "primary" | "ghost";
  children: ReactNode;
};

export function GameLink({ variant = "primary", children, className = "", ...rest }: LinkProps) {
  return (
    <motion.a
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.98 }}
      onMouseEnter={() => sound.playUi("hover")}
      className={buttonClass(variant, className)}
      {...rest}
    >
      <ButtonChrome>{children}</ButtonChrome>
    </motion.a>
  );
}

function Corner({ className }: { className: string }) {
  return (
    <span
      className={`pointer-events-none absolute h-2 w-2 border-l border-t border-gold-300/80 ${className}`}
    />
  );
}

export function IconButton({
  label,
  onClick,
  children,
  active,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  active?: boolean;
}) {
  return (
    <button
      aria-label={label}
      title={label}
      onMouseEnter={() => sound.playUi("hover")}
      onClick={() => {
        sound.playUi("click");
        onClick();
      }}
      className={`pointer-events-auto flex h-10 w-10 items-center justify-center border backdrop-blur-md transition-colors ${
        active
          ? "border-gold-400/50 bg-gold-500/15 text-gold-300"
          : "border-mist-100/15 bg-black/30 text-mist-300 hover:border-gold-400/40 hover:text-gold-300"
      }`}
    >
      {children}
    </button>
  );
}

export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`flex items-center gap-3 text-[11px] uppercase tracking-[0.42em] text-gold-400/90 ${className}`}>
      <span className="h-px w-8 bg-gold-400/60" />
      {children}
    </div>
  );
}

export function Diamond({ className = "" }: { className?: string }) {
  return <span className={`inline-block h-1.5 w-1.5 rotate-45 bg-gold-400 ${className}`} />;
}

const icon = "h-4 w-4";

export const Icons = {
  sound: (on: boolean) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={icon}>
      <path d="M4 9v6h4l5 4V5L8 9H4z" />
      {on ? (
        <>
          <path d="M16 9a4 4 0 0 1 0 6" />
          <path d="M18.5 6.5a8 8 0 0 1 0 11" />
        </>
      ) : (
        <path d="M17 9l5 6M22 9l-5 6" />
      )}
    </svg>
  ),
  pause: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={icon}>
      <path d="M8 5v14M16 5v14" />
    </svg>
  ),
  exit: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={icon}>
      <path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10" />
    </svg>
  ),
  help: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={icon}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17h.01" />
    </svg>
  ),
  close: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={icon}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),
  external: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={icon}>
      <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />
    </svg>
  ),
  github: (
    <svg viewBox="0 0 24 24" fill="currentColor" className={icon}>
      <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.6 9.6 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2z" />
    </svg>
  ),
  linkedin: (
    <svg viewBox="0 0 24 24" fill="currentColor" className={icon}>
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4V21H3zM9.5 9.75h3.8v1.6h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.65 4.77 6.1V21h-4v-5c0-1.2-.02-2.73-1.66-2.73-1.67 0-1.93 1.3-1.93 2.64V21h-4z" />
    </svg>
  ),
  mail: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={icon}>
      <rect x="3" y="5" width="18" height="14" rx="1" />
      <path d="M3 7l9 6 9-6" />
    </svg>
  ),
  download: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={icon}>
      <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </svg>
  ),
  arrowRight: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={icon}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
  arrowLeft: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={icon}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3">
      <path d="M5 12l5 5L20 7" />
    </svg>
  ),
};
