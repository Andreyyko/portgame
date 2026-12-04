"use client";

import { useMemo } from "react";
import { projects } from "@/data/projects";
import { PLAYER_START, resolveTargetPositions } from "@/lib/world";
import { Target } from "./Target";

/** Places one target per project; driven entirely by `data/projects.ts`. */
export function ProjectTargets() {
  const positions = useMemo(() => resolveTargetPositions(projects), []);
  return (
    <group>
      {projects.map((project, i) => {
        const [x, z] = positions[i];
        // Face the spot where the player enters the clearing.
        const facing = Math.atan2(PLAYER_START.x - x, PLAYER_START.z - z);
        return <Target key={project.id} project={project} index={i} position={[x, z]} facing={facing} />;
      })}
    </group>
  );
}
