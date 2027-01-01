# Homepage Hub Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cut the homepage from ~27 screens to ~9 for hiring managers by moving client-facing and duplicate sections to existing pages.

**Architecture:** Template-only change. `_layouts/default.html` drops includes; `/consulting/` gains three of them; nav, hero CTAs and a few hard-coded anchors follow.

**Tech Stack:** Jekyll 3.10, Liquid, hand-written CSS, vanilla JS. No test runner; QA is `jekyll build` + `node scripts/link-check.js` + measuring `document.documentElement.scrollHeight` in the browser pane.

**Spec:** `docs/superpowers/specs/2026-12-11-homepage-hub-design.md`

## Global Constraints

- No copy rewrites beyond CTA order, nav labels and the one-line foundations row.
- British English. No invented facts.
- Keep the skip link, `:focus-visible`, and `view-transition-name: site-nav` intact.
- Every removed include file stays on disk (other pages or later use).

## Review Focus

- Pinned wheel sections on `/consulting/` must pin and scroll like they did on home (main.js loads via `toolbar-scripts.html`).
- The transition section's "How I can help" button must not link `/consulting/` to itself.
- No link anywhere still targets a removed homepage anchor (`/#aiml`, `/#ai-transition`, `#skills`, `#expertise`, `#credentials`).
- Mobile (<768px) consulting page still shows the wheel sections as plain lists.
- Testimonials: spec said hide while placeholders, but all five are `verified: true` (confirmed 4 Nov 2026), so they stay.

---

### Task 1: Homepage sections and hero

**Files:** `_layouts/default.html`, `_includes/hero.html`, `_includes/projects.html`, `_includes/evidence.html`

- [ ] Remove `foundations`, `transition`, `lifecycle`, `ai-ml`, `explainers`, `skills`, `principles` includes from `default.html`. Order after: hero, projects, marquee, expertise, evidence, about, timeline, credentials, writing, testimonials, contact.
- [ ] Hero: delete the `<aside class="exp-card">` flood card; CTAs become Projects (btn-primary, `#projects`), CV, Research, Consultancy (btn-outline).
- [ ] Projects: add one `<p class="proj-foundations">` after the grid: "Early projects, revisited:" + links to each `site.data.foundations` entry (title → url).
- [ ] Evidence: accept `include.limit` (default all); heading uses "Questions" copy unchanged; the home call passes `limit=3`; button reads "All seven questions, with methods".
- [ ] Build; confirm `_site/index.html` has no `id="aiml"`, `id="lifecycle"`, `id="principles"`.

### Task 2: Move sections to /consulting/

**Files:** `consulting/index.html`, `_includes/transition.html`

- [ ] Close the experience section before "Start with one task"; insert `transition`, `lifecycle`, `principles` includes; wrap "Start with one task" in its own section.
- [ ] Experience link `/#ai-transition` → `#ai-transition`.
- [ ] In `transition.html`, wrap the "How I can help" button in `{% unless page.url == "/consulting/" %}`.
- [ ] Build; in the browser at desktop width, scroll the consulting page and confirm the lifecycle dial pins and advances.

### Task 3: Nav, links, docs

**Files:** `_includes/nav.html`, `_includes/navigator.html`, `lab/index.html`, `research/index.html`, `CLAUDE.md`

- [ ] Nav: Projects · About · Experience (`#timeline`) · Research · Lab · CV (`/cv/`) · Get in touch.
- [ ] Navigator: add Consultancy and CV entries.
- [ ] Lab and Research back links: `/#aiml` "Back to AI & ML" → `/#projects` "Back to projects".
- [ ] CLAUDE.md: update the include notes for moved sections and the stale placeholder-testimonials line.

### Task 4: Verify

- [ ] `LANG=C.utf8 bundle exec jekyll build` succeeds; `node scripts/link-check.js` reports no broken links.
- [ ] Re-measure home `scrollHeight / innerHeight` at 1024×768: expect ≈ 9–11 screens.
- [ ] Check home at 375px wide for layout breaks.
