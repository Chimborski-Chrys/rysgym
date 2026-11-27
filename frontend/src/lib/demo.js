// Demo build (VITE_DEMO=1) — a static deployment with no backend.
//
// Pages can only serve static files, so there is no backend: sign-in, per-profile sync
// and the admin dashboard all need the Node backend and are simply not part of a demo build.
// The app therefore stays in guest mode (everything in localStorage) and boots with a seeded
// example history (demoSeed.js), so the charts, heatmap, streaks and "last time you lifted…"
// pre-fills have something to show instead of an empty shell.
//
// Only these constants are shared with normal builds: Vite replaces VITE_DEMO at build
// time, so the demo-only UI folds away and the seed generator — imported dynamically — never
// lands in a self-hosted bundle.
export const DEMO = import.meta.env.VITE_DEMO === '1'
export const DEMO_SEEDED = 'gym_demo_seeded_v1'
// Project URL for the "self-host" / "source code" links; empty hides them.
// Só http(s): um valor como javascript: nunca vira link.
export const REPO = /^https?:\/\//i.test(import.meta.env.VITE_REPO_URL || '') ? import.meta.env.VITE_REPO_URL : ''
// Link de download do APK; só https (instalador não pode ir por http). Vazio esconde a opção.
export const APK = /^https:\/\//i.test(import.meta.env.VITE_APK_URL || '') ? import.meta.env.VITE_APK_URL : ''
// Quem responde pelos dados desta instalação (página "Privacidade") — texto livre, aparado.
export const OWNER = (import.meta.env.VITE_OWNER_NAME || '').trim().slice(0, 80)
// E-mail de contato para pedidos sobre dados; só vira link mailto: se parecer e-mail simples (sem ?&#%,; para não injetar cc/body).
const CONTACT_RE = /^[^\s@<>"'?&#%,;]+@[^\s@<>"'?&#%,;]+\.[^\s@<>"'?&#%,;]+$/
const contactRaw = (import.meta.env.VITE_CONTACT_EMAIL || '').trim()
export const CONTACT = CONTACT_RE.test(contactRaw) ? contactRaw : ''
