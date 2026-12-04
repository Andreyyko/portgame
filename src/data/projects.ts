import type { Project } from "@/types/project";

/**
 * Every entry becomes a target in the world and a card in the portfolio view.
 * Add, remove or reorder entries freely — targets are placed automatically
 * unless `target.position` is set.
 */
export const projects: Project[] = [
  {
    id: "kozak-auto",
    title: "Kozak Auto",
    tagline: "Cars from European leasing auctions, delivered turnkey",
    description:
      "Marketing and service website for a company that imports cars from European leasing auctions: catalog, turnkey services, delivery, FAQ, and lead forms for vehicle selection.",
    year: "2025",
    role: "Full-Stack Developer",
    contribution:
      "Built the catalog and landing experience, request forms, and service / delivery / about pages with a clear path from browsing cars to submitting a lead.",
    technologies: ["Next.js", "TypeScript", "React", "Tailwind CSS", "REST APIs"],
    features: [
      "In-stock car catalog",
      "Turnkey services: selection, purchase, customs clearance",
      "Benefits and FAQ sections",
      "Lead forms for selection and delivery",
    ],
    achievements: ["Live production site for an automotive business", "Clear funnel from catalog to inquiry"],
    images: [{ src: "/projects/kozak-auto.jpg", alt: "Kozak Auto website" }],
    liveUrl: "https://www.kozakauto.ua/",
    accent: "#c9a35a",
    target: { variant: "wooden" },
  },
  {
    id: "rok-mental-health",
    title: "ROK-M",
    tagline: "Resource-oriented cognitive methodologies",
    description:
      "Interactive mental-health platform where psychology meets creative UX. Users explore a library of 1000+ cognitive methodologies, practice exercises, and unlock paid access through Stripe — all powered by a structured content pipeline and REST APIs.",
    year: "2025",
    role: "Full-Stack Developer",
    contribution:
      "Built the frontend experience and backend integrations: parsed and normalized 1000+ methodologies into a searchable content model, exposed them through REST APIs, wired Stripe subscriptions/payments, and shaped the animated UI for practices and self-discovery flows.",
    technologies: [
      "Next.js",
      "TypeScript",
      "React",
      "Node.js",
      "REST APIs",
      "Stripe",
      "MongoDB",
      "Framer Motion",
      "GSAP",
    ],
    features: [
      "1000+ methodologies ingested via parsing and content pipelines",
      "REST APIs for catalog, search, progress, and user access",
      "Stripe payments and subscription unlocks",
      "Interactive exercises with motion-led UX",
      "Responsive experience for calm, focused sessions",
    ],
    achievements: [
      "Scaled content library past 1000 structured methodologies",
      "End-to-end paid access flow with Stripe",
    ],
    images: [{ src: "/projects/rok-mental-health.jpg", alt: "ROK-M mental health website" }],
    liveUrl: "https://www.rok-mentalhealth.com/",
    accent: "#9bb7a0",
    target: { variant: "runic" },
  },
  {
    id: "gg-bussey",
    title: "George G. Bussey & Co.",
    tagline: "British sporting house reborn for the clubhouse",
    description:
      "Shopify storefront for a historic British sporting brand: clothing and sporting goods with heritage storytelling, clubhouse atmosphere, and a modern checkout experience.",
    year: "2025",
    role: "Full-Stack Developer",
    contribution:
      "Worked on the Shopify storefront and commerce flow — catalog, cart, checkout, and Storefront / Admin API integrations.",
    technologies: ["Shopify", "Liquid", "JavaScript", "GraphQL", "CSS3"],
    features: [
      "Clothing and Sporting Goods catalog",
      "Cart and multi-payment checkout",
      "Brand history — The House",
      "Newsletter and store policies",
    ],
    achievements: ["Production Shopify storefront", "Consistent brand tone from story to shop"],
    images: [{ src: "/projects/gg-bussey.jpg", alt: "George G. Bussey & Co. storefront" }],
    liveUrl: "https://ggbussey.com/",
    accent: "#8fa7ff",
    target: { variant: "portal" },
  },
  {
    id: "rol-comfort",
    title: "Rol-Comfort",
    tagline: "Roller blinds, shutters, and sun-protection systems",
    description:
      "Catalog and corporate website for a roller-fabric and components supplier: collections, hardware, wishlist, cart, and measurement / consultation request forms.",
    year: "2024",
    role: "Full-Stack Developer",
    contribution:
      "Built catalog UX for fabrics and components, bilingual UA/EN support, wishlist/cart flows, and contact forms for leads.",
    technologies: ["Next.js", "TypeScript", "React", "Tailwind CSS", "REST APIs"],
    features: [
      "Fabric and component catalogs",
      "Wishlist and cart",
      "UA / EN localization",
      "Consultation and measurement request form",
    ],
    achievements: ["Practical B2C + B2B catalog experience", "Fast path to manager contact"],
    images: [{ src: "/projects/rol-comfort.jpg", alt: "Rol-Comfort website" }],
    liveUrl: "https://www.rolcomfort.com/",
    accent: "#7fc8a9",
    target: { variant: "crystal" },
  },
  {
    id: "sole-brand",
    title: "Sole",
    tagline: "A womenswear house of quiet aristocracy",
    description:
      "Brand website for fashion house Sole: philosophy, collections, and boutique contact in Lviv, with a focus on aesthetics and the right piece for every moment.",
    year: "2025",
    role: "Frontend Developer",
    contribution:
      "Crafted an elegant brand storefront with strong visuals, refined typography, and clear navigation to collections and contact.",
    technologies: ["WordPress", "JavaScript", "CSS3", "HTML5", "Responsive Design"],
    features: [
      "Brand storytelling and house opening narrative",
      "Womenswear collection presentation",
      "Boutique contacts in Lviv",
      "Responsive visual layout",
    ],
    achievements: ["Strong fashion tone across the site", "Clear contact CTA for clients"],
    images: [{ src: "/projects/sole-brand.jpg", alt: "Sole brand website" }],
    liveUrl: "https://sole-brand.com/",
    accent: "#c58cff",
    target: { variant: "shield" },
  },
  {
    id: "industrial-park",
    title: "Industrial Park Gorodok",
    tagline: "Next-generation industrial park on the EU border",
    description:
      "Corporate website for industrial park Zahid Resurs: location, infrastructure, advantages, team, partners, and partnership inquiries near the EU border.",
    year: "2025",
    role: "Full-Stack Developer",
    contribution:
      "Delivered a multi-section landing with UA/EN support, territory maps/schemes, team and partners blocks, and contact forms for investors and residents.",
    technologies: ["Next.js", "TypeScript", "React", "Tailwind CSS", "Framer Motion"],
    features: [
      "Park and infrastructure presentation",
      "Territory scheme and logistics advantages",
      "Team and partners",
      "Contact forms with UA / EN",
    ],
    achievements: ["Large-scale corporate landing", "Clear B2B value presentation"],
    images: [{ src: "/projects/industrial-park.jpg", alt: "Industrial Park Gorodok website" }],
    liveUrl: "https://www.industrialpark.info/",
    accent: "#e0855f",
    target: { variant: "wooden" },
  },
  {
    id: "q-view",
    title: "q-view",
    tagline: "Polyglot explorer for logs, metrics, traces & profiles",
    description:
      "A Grafana Explore–style client for observability data: browse logs, metrics, traces, and profiles against Loki, Prometheus, Tempo, and Pyroscope-compatible sources — fully client-side with split views, query history, and embeddable URLs.",
    year: "2025",
    role: "Full-Stack Developer",
    contribution:
      "Built and iterated on the React explorer UI: multi-source datasources, query panels, visualization modes, and URL-driven state for shareable investigations.",
    technologies: ["React", "TypeScript", "Vite", "pnpm", "Turbo"],
    features: [
      "Logs, metrics, traces, and flux browsers",
      "Split views and multi-query execution",
      "Datasource auth, headers, and shared config",
      "Hash routing for static deploys",
      "100% client-side processing",
    ],
    achievements: [
      "Grafana Explore alternative for Gigapipe stacks",
      "Compatible with Loki, Prometheus, Tempo, Pyroscope",
    ],
    images: [{ src: "/projects/q-view.jpg", alt: "q-view observability explorer" }],
    githubUrl: "https://github.com/Andreyyko/q-view",
    accent: "#6ec8ff",
    target: { variant: "portal", position: [-21, -8] },
  },
  {
    id: "minecraft-gradient",
    title: "Minecraft Gradient Text",
    tagline: "Live gradient text generator for Minecraft formats",
    description:
      "A Vue toolkit that generates Minecraft gradient text across 13+ formats with live preview, vanilla color codes, color pickers, and localization — built for creators who need fast, accurate formatting.",
    year: "2024",
    role: "Frontend Developer",
    contribution:
      "Implemented the interactive generator UI: live preview pipeline, format exporters, color tooling, and localization for self-serve Minecraft text styling.",
    technologies: ["Vue 3", "TypeScript", "Vite", "CSS3"],
    features: [
      "13+ text format exporters",
      "Vanilla Minecraft color codes",
      "Live preview with color picker",
      "Localization support",
    ],
    achievements: ["Fast creator-facing utility", "Clean Vue 3 architecture"],
    images: [{ src: "/projects/minecraft-gradient.jpg", alt: "Minecraft gradient text generator" }],
    githubUrl: "https://github.com/Andreyyko/minecraft-gradient-text-generator",
    accent: "#5dce7a",
    target: { variant: "portal", position: [-24, -18] },
  },
  {
    id: "settlement-xrpp",
    title: "settlement-xrpp",
    tagline: "Settle Interledger payments with on-ledger XRP",
    description:
      "An XRP settlement engine for Interledger: settle connector payments using on-ledger XRP transfers, with Redis-backed state, Rippled integration, Docker packaging, and automated CI.",
    year: "2023",
    role: "Backend Developer",
    contribution:
      "Worked on the settlement engine service: XRP ledger transfers, connector hooks, Redis isolation, configuration via env, and containerized delivery.",
    technologies: ["TypeScript", "Node.js", "Redis", "Docker", "Jest", "XRP Ledger"],
    features: [
      "On-ledger XRP settlement for Interledger",
      "Rippled WebSocket / JSON-RPC integration",
      "Redis-backed settlement state",
      "Docker Compose + CircleCI pipeline",
    ],
    achievements: ["Apache-2.0 open-source settlement engine", "Testnet-ready defaults with mainnet support"],
    images: [{ src: "/projects/settlement-xrpp.jpg", alt: "XRP settlement engine" }],
    githubUrl: "https://github.com/Andreyyko/settlement-xrpp",
    accent: "#38bdf8",
    target: { variant: "portal", position: [19, -22] },
  },
];

export const getProject = (id: string | null) =>
  id ? projects.find((p) => p.id === id) ?? null : null;
