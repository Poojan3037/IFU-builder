You're building the full STATIC UI for "Smart IFU Builder". Read these first:
- docs/REQUIREMENTS.md (source of truth for every screen, field, label and state)
- CLAUDE.md and AGENTS.md (conventions; this Next.js 16 has breaking changes, so check
  node_modules/next/dist/docs/ for App Router, layouts, route groups, params-as-Promise,
  and View Transitions before you write any route)
- .claude/skills/component-architecture and .claude/skills/design-to-shadcn

GOAL
A polished, production-quality, purely static front end: every screen and every state,
with modern UI/UX, smooth animations and scroll effects. NO backend: no Prisma, no Better
Auth, no Server Actions, no real fetches. All data comes from typed mock fixtures. Forms
are visual only (RHF + zod can be wired for client-side validation UX, with submit going
to a fake delay + toast + router.push).

PACKAGES (ask for approval before installing, and list them in one message)
- shadcn/ui via CLI (init with Tailwind v4, plus the components listed below) + lucide-react
- motion (Framer Motion, import from "motion/react")
- next-themes (light/dark)
- react-hook-form, zod, @hookform/resolvers (visual validation)
- sonner (toasts, via the shadcn "sonner" component)
- Optional, ask separately: lenis (smooth inertial scroll on the landing page only)
shadcn components: button, card, input, textarea, label, select, checkbox, switch,
radio-group, tabs, toggle-group, badge, table, dropdown-menu, dialog, alert-dialog, sheet,
tooltip, progress, separator, avatar, skeleton, scroll-area, popover, calendar, form,
sonner, breadcrumb, pagination, command.

DESIGN SYSTEM: "clinical-modern"
- Feel: trustworthy medtech, calm, precise. White/slate surfaces, a teal-blue primary
  (e.g. oklch teal ~ hsl(188 85% 35%)), sky accent, soft radial gradient meshes, subtle grid
  or dot backgrounds, frosted-glass cards (backdrop-blur, 1px translucent border),
  generous whitespace, 12–16px radii.
- Semantic colours, used consistently and never as the only signal (always icon + text):
  success/green = Completed/Looks good, warning/amber = Draft/Advisory,
  info/blue = Ready, danger/red = Blocking, risk class C/D red-tinted badges.
- Define every token as a CSS variable in globals.css (@theme for Tailwind v4) with full
  light AND dark values. Theme toggle in headers.
- Typography: Geist Sans for UI, Geist Mono for IDs/versions; a serif (e.g. Source Serif
  via next/font) only inside the IFU document preview, to read as a printed document.
- Dates as DD-MM-YYYY, relative on the dashboard ("2 days ago"), en-IN locale.

MOTION SYSTEM (build this first, reuse it everywhere)
Create src/components/shared/motion/ with small client components and shared variants:
- lib/motion.ts: easing tokens (ease-out-expo [0.16,1,0.3,1]), durations (fast 0.15,
  base 0.3, slow 0.6), spring presets, variants: fadeUp, fadeIn, scaleIn, staggerContainer,
  slideInFromLeft/Right, blurIn.
- <Reveal> (whileInView, once, viewport margin -80px), <Stagger>/<StaggerItem>,
  <ParallaxLayer speed> (useScroll + useTransform), <ScrollProgress> (top bar),
  <AnimatedNumber> (count-up on view), <MagneticButton> (subtle cursor follow),
  <PageTransition> (AnimatePresence-keyed route content), <TextReveal> (word-by-word).
- Respect prefers-reduced-motion everywhere (MotionConfig reducedMotion="user" in the
  root provider; parallax/magnetic effects turn off entirely).
- Animate only transform/opacity/filter. No layout thrash. Keep 60fps.
- Keep "use client" at these leaf wrappers so pages and layouts stay Server Components.

SCREENS (match REQUIREMENTS.md copy, fields and states exactly)

0. Landing page "/" (public, route group (marketing)). This is the showcase for scroll effects:
   - Sticky glass navbar that shrinks and gains a border on scroll; ScrollProgress bar.
   - Hero: TextReveal headline "Create compliant device instructions in minutes, not days.",
     sub-line, primary/secondary CTAs (MagneticButton), animated gradient mesh, and a
     floating, parallax-layered mock of the app (dashboard card + compliance card + A4 page)
     that tilts and separates as you scroll.
   - Trust strip: "Aligned with MDR 2017 · CDSCO · IS/ISO 15223-1 · DPDP-ready" chips.
   - "How it works": 4 wizard steps on a sticky-scroll storytelling section (left text
     changes step by step while the right visual morphs: form → category cards →
     section editor → compliance check), using useScroll progress.
   - Feature bento grid (staggered reveal, hover lift + spotlight gradient following cursor):
     built-in regulatory guidance, live applicability, auto compliance checks, A4 preview,
     one-click PDF, versioning/audit trail.
   - Compliance showcase: animated issue cards resolving from red/amber to green on scroll.
   - Stats with AnimatedNumber ("< 30 min to first IFU", "16 section types", "20 rules").
   - Personas (RA executive, Founder/QA, Importer), FAQ (accordion), final CTA band, footer
     with the regulatory disclaimer.

1. S1 Auth (route group (auth)): /login, /signup, /forgot-password, /reset-password.
   Split screen: left brand panel (headline, 3 feature bullets with staggered entrance,
   slow-drifting gradient), right card with Log In / Sign Up tabs (animated underline via
   layoutId), Google button, remember me, DPDP consent checkbox, password strength meter.
   Include states: inline errors, loading button, "check your email" success view,
   unverified-email banner sample, lockout message.

2. S2 Dashboard /dashboard. App shell header (logo, EN chip, theme toggle, avatar menu).
   Title + "+ Create New IFU"; 3 stat cards with AnimatedNumber; search + Status and
   Risk Class filters (client-side filtering of mocks, URL ?q= optional); table with
   category icon, model, category, risk badge, status badge, relative date, row actions by
   status, overflow menu (Duplicate, Delete → AlertDialog); pagination. Rows animate in
   staggered; filter changes animate with AnimatePresence + layout. Also build the
   first-time empty state (illustration + 3-step explainer) and the "No documents match"
   state, reachable via ?state=empty / a toggle.

3. Wizard shell /ifu/[id]/... layout: 4-step stepper (1 Basic Info → 2 Category & Risk →
   3 Document Sections → 4 Review & Export) with animated progress connector and
   check-mark morph, "Saved · just now" autosave indicator (fake), Back to Dashboard.
   Step content changes use a directional slide (forward = from right, back = from left).

4. S3 Basic Info: every field in the S3 table. Segmented manufacturer type that reveals
   importer fields and the country field with an animated height expand; licence type
   options filtered by type; Indian state select; PIN; +91 phone; date picker;
   description counter. Save as Draft / Continue; unsaved-changes dialog.

5. S4 Category & Risk: 6 category cards (radio group, icon, spring-scale on select,
   shared-layout highlight ring), sterile/reusable toggles + conditional questions,
   Class A–D segmented control, a "Risk Class Helper" Sheet with a step-through
   questionnaire ending in a suggestion. Live green "Based on your answers, we'll include:"
   panel that animates items in and out as answers change (drive it from a pure
   applicability function on mock rules per §7). Amber consistency warnings.

6. S5 Sections /ifu/[id]/sections/[sectionKey]: top bar with device name + animated
   progress ("5 of 8 sections complete"); left section nav with states
   (complete / current / not started / required red dot) and a sliding active indicator;
   right editor: a static rich-text-looking toolbar + contentEditable or textarea (no Tiptap
   yet), multiple fields per section, structured fields (storage temp/humidity/light,
   sterilisation method, shelf life), blue compliance-tip card, Previous / Save & Exit /
   Mark Complete & Continue (confetti-free; use a subtle check burst). On mobile the nav
   collapses into a Sheet drawer.

7. S6 Compliance: scanning animation on entry (progress shimmer → results), summary
   banner (issues variant + "All checks passed" variant), Blocking cards first, then
   Advisory (staggered), each with "Go to this section →"; dismiss-advisory dialog with a
   reason; "Looks good" list; Re-run Check; Continue to Preview disabled with a tooltip;
   disclaimer footer.

8. S7 Preview: Document View / Print Layout toggle (animated); A4 pages (210:297 aspect,
   serif, header "Document v1.0 · Issued DD-MM-YYYY", footer "Page X of Y"), numbered
   sections from mock content; top-bar page indicator that updates on scroll
   (useScroll/IntersectionObserver); pages fade/scale in as they enter; zoom control;
   read-only "View" variant for Completed docs; disclaimer footer.

9. S8 Export: file name input (.pdf enforced), language select (English only), toggles
   (cover page, symbol glossary, DRAFT watermark) that update a live mini thumbnail;
   Generate PDF → fake 2s progress → success panel "Your document is ready · Generated in
   2.1 seconds" with a check-draw SVG animation; Download (no-op); export history list;
   disclaimer footer.

Also: a 404 page, loading.tsx skeletons for dashboard and wizard routes, and a profile
page stub from the avatar menu.

STRUCTURE & CONVENTIONS (non-negotiable, from CLAUDE.md)
- Routes thin in src/app; UI in src/features/<feature>/components with
  X.container.tsx (mock data + local state) / X.presentation.tsx (pure props → JSX) /
  X.hooks.ts. Features: marketing, auth, dashboard, ifu-wizard, sections, compliance,
  preview, export.
- Mock data in src/features/<feature>/mock-data.ts, typed with types.ts that mirror the
  conceptual model in REQUIREMENTS §9 (DocumentStatus, RiskClass, DeviceCategory,
  SectionKey...). Section catalogue in src/features/sections/catalogue.ts (§7 table).
- Arrow functions only, explicit Props interfaces, no React.FC, no `any`, cn() for classes,
  never edit components/ui/*, wrap instead. Hard limit of 300 lines per file: split.
- Server Components by default. "use client" only on interactive and motion leaves.
- Accessibility: WCAG 2.1 AA, keyboard-operable cards, toggles and stepper, visible focus
  rings, aria-live for the includes panel and save status, semantic headings.
- Responsive: desktop ≥1280 as designed, tablet ≥768 fully usable, mobile ≥360 readable.

WORKFLOW
1. Propose the package list and wait for approval. Then init shadcn, the theme tokens, fonts,
   the providers (ThemeProvider, MotionConfig, Toaster) and the motion primitives.
2. Build in this order, checking each against REQUIREMENTS: landing → S1 → app shell + S2 →
   wizard shell → S3 → S4 → S5 → S6 → S7 → S8 → empty/loading/404 states.
3. After each screen, run `npm run lint` and `npx tsc --noEmit`, and fix everything.
4. At the end, run `npm run build`, start `npm run dev`, and visually verify every route in
   the browser in light and dark mode at 1280px, 768px and 375px, with reduced motion on
   and off. Report any deviations from REQUIREMENTS.md.
