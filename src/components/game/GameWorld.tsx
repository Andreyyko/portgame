"use client";

import { Suspense } from "react";
import { Atmosphere } from "./Environment";
import { Terrain } from "./Terrain";
import { Forest } from "./Forest";
import { Grass } from "./Grass";
import { Ruins } from "./Ruins";
import { Lanterns } from "./Lanterns";
import { SkillSanctum } from "./SkillSanctum";
import { Shrine } from "./Shrine";
import { ProjectTargets } from "./ProjectTargets";
import { PracticeRange } from "./PracticeRange";
import { AmbientParticles } from "./ParticleEffects";
import { ImpactEffects } from "./ImpactEffects";
import { ArrowSystem } from "./ArrowSystem";
import { Bow } from "./Bow";
import { PlayerController } from "./PlayerController";
import { CameraDirector } from "./CameraDirector";
import { SceneReady } from "./SceneReady";

export function GameWorld() {
  return (
    <>
      <Atmosphere />
      {/* SceneReady outside Suspense so the failsafe can fire even while geo streams in. */}
      <SceneReady />
      <Suspense fallback={null}>
        <Terrain />
        <Forest />
        <Grass />
        <Ruins />
        <Lanterns />
        <SkillSanctum />
        <Shrine />
        <ProjectTargets />
        <PracticeRange />
        {/* LightShafts removed — large transparent planes were washing/darkening the view. */}
        <AmbientParticles />
        <ImpactEffects />
        <ArrowSystem />
        <Bow />
      </Suspense>
      <PlayerController />
      <CameraDirector />
    </>
  );
}
