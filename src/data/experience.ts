export interface ExperienceEntry {
  period: string;
  role: string;
  company: string;
  summary: string;
}

export interface Stat {
  value: string;
  label: string;
}

export const stats: Stat[] = [
  { value: "3+", label: "Years of experience" },
  { value: "2", label: "Companies shipped with" },
  { value: "12", label: "Core technologies" },
];

export const experience: ExperienceEntry[] = [
  {
    period: "Apr 2025 — Present",
    role: "Full-Stack Developer",
    company: "Cyphoria",
    summary:
      "Building web applications with Next.js, TypeScript, and Node.js across frontend and backend. Shipping Shopify e-commerce features via Storefront and Admin GraphQL APIs, handling webhooks and product/inventory/order sync, maintaining APIs with auth and validation, and supporting Docker-based delivery.",
  },
  {
    period: "Sep 2023 — Nov 2024",
    role: "Full-Stack Developer",
    company: "Velora",
    summary:
      "Developed frontend and backend features with Angular, Node.js, and REST APIs. Built CRUD flows, connected UIs to services and databases (MongoDB and SQL), implemented validation and business logic, integrated third-party APIs, and collaborated on bugfixes and feature delivery.",
  },
];

export const expertise: { title: string; description: string }[] = [
  {
    title: "Full-Stack Web Apps",
    description: "End-to-end features with React, Next.js, TypeScript, and Node.js — from UI to APIs.",
  },
  {
    title: "E-commerce & Shopify",
    description: "Storefront and Admin GraphQL integrations, cart/checkout, webhooks, and catalog sync.",
  },
  {
    title: "APIs & Data",
    description: "REST services, auth, validation, and work with PostgreSQL, MongoDB, and SQL.",
  },
  {
    title: "Delivery & Quality",
    description: "Docker workflows, clean maintainable code, debugging, and collaborative code review.",
  },
];
