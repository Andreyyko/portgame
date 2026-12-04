export type SkillCategory = "Language" | "Frontend" | "Backend" | "Data" | "Tooling";

export interface Skill {
  name: string;
  category: SkillCategory;
  note: string;
}

/** Core skills shown in the sanctum and portfolio toolkit. */
export const skills: Skill[] = [
  { name: "TypeScript", category: "Language", note: "Typed application code" },
  { name: "JavaScript", category: "Language", note: "Modern ES across the stack" },
  { name: "React", category: "Frontend", note: "Reusable UI components" },
  { name: "Next.js", category: "Frontend", note: "App Router and full-stack apps" },
  { name: "Node.js", category: "Backend", note: "Services and tooling" },
  { name: "NestJS", category: "Backend", note: "Modular API architecture" },
  { name: "Express.js", category: "Backend", note: "Lean HTTP services" },
  { name: "REST APIs", category: "Backend", note: "Integrations and contracts" },
  { name: "PostgreSQL", category: "Data", note: "Relational data modeling" },
  { name: "MongoDB", category: "Data", note: "Document-oriented stores" },
  { name: "Docker", category: "Tooling", note: "Consistent local and deploy flows" },
  { name: "Git", category: "Tooling", note: "GitFlow, reviews, and CI" },
];
