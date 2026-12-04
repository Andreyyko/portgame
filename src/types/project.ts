export type TargetVariant = "wooden" | "runic" | "portal" | "crystal" | "shield";

export interface ProjectImage {
  src: string;
  alt: string;
}

export interface Project {
  id: string;
  title: string;
  tagline: string;
  description: string;
  year: string;
  role: string;
  contribution: string;
  technologies: string[];
  features: string[];
  achievements: string[];
  images: ProjectImage[];
  liveUrl?: string;
  /** Opens the repository instead of a live site. */
  githubUrl?: string;
  /** Hex color used for the target glow and showcase accents. */
  accent: string;
  target: {
    variant: TargetVariant;
    /** Optional world position [x, z]. Auto-placed along an arc when omitted. */
    position?: [number, number];
  };
}
