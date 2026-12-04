export type Phase =
  | "loading"
  | "intro"
  | "about"
  | "entering"
  | "game"
  | "contact"
  | "gallery";

export type Quality = "high" | "low";

export type Vec3Tuple = [number, number, number];

export interface CameraShot {
  position: Vec3Tuple;
  lookAt: Vec3Tuple;
  fov?: number;
}
