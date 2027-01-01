# Homepage as a hub — design

Date: 2026-12-11. Status: approved and built. The homepage layout
was then replaced by the coastal scene (24 December 2026); the moves to
sub-pages, nav and back links still stand.

## Intent

The homepage is about 27 screens long (21,000px at 1024×768, 17 sections).
Paul wants it shorter, and the reader to serve first is the **hiring
manager** for AI/ML engineering and full-stack roles. That reader wants
four things fast: what Paul builds, proof it works, his track record, and
the CV. The homepage becomes a short hub for that reader; everything else
lives on the page that already covers it in depth.

## Goals

- Homepage at roughly 9 screens at 1024×768 (down from 27).
- Projects and CV are the first two calls to action.
- No content is deleted: every section either stays, moves to a sub-page,
  or is already covered elsewhere (`/research/`, `/lab/`, `/cv/`).

## Non-goals

- No copy rewrites. Hero text, section text and data files stay as they
  are, apart from CTA order and nav labels.
- No new pages.
- No visual redesign of sections that stay.

## Anti-goals

- Anything that makes a hiring manager click more to find projects,
  history or the CV.
- Broken in-page links (`/#aiml` etc.) or a pinned scroll section that
  stops working after it moves.

## Approaches considered

- **A. Homepage as a hub (picked).** Keep the essentials, move the rest
  to existing pages. Biggest cut for the least new writing.
- B. Minimal landing plus a new `/about/` page. Shorter still, but a new
  page and an extra click to see history.
- C. Keep everything, collapse it (accordions, plain lists). Only about
  15 screens, and collapsed content rarely gets opened.

Paul picked A.

## The design

### New homepage order

| Section | Fate | Screens (before → est. after) |
|---|---|---|
| Hero | Keep. Drop the flood-study card (the proof strip covers it). CTAs reordered: **Projects** (primary), **CV**, Research, Consultancy | 2.0 → ~1.5 |
| Projects | Keep as is. Foundations shrink to one line of links underneath ("Early projects: …") | 1.8 → 1.9 |
| Marquee | Keep | 0.1 |
| Expertise | Keep | 0.8 |
| Evidence | Keep, first 3 of 7 cards, link to all seven on `/research/` | 2.1 → ~0.9 |
| About | Keep | 1.3 |
| Timeline | Keep (the track record) | 1.6 |
| Credentials | Keep | 0.6 |
| Writing | Keep include (hides itself while no blog post is published) | 0 |
| Contact | Keep | 0.7 |

### Moved or removed from the homepage

| Section | Goes to | Why |
|---|---|---|
| From cloud to AI (`transition`) | `/consulting/` | Client pitch, not a hiring pitch |
| Lifecycle dial | `/consulting/` | How a client engagement runs |
| Principles drum | `/consulting/` | How Paul works with clients |
| AI & ML cards (`ai-ml`) | Off the homepage (include kept) | Generic capability claims; Expertise + Projects + Evidence prove the same thing |
| Explainers | Off the homepage | Already on `/research/` and `/lab/` |
| Skills | Off the homepage | Covered by `/cv/` |
| Foundations (full cards) | Replaced by the one-line link row | Early coursework; weak signal for this reader |
| Testimonials | Hidden while all are placeholders | "Placeholder" pills cost credibility |

### Nav

Projects · About · Experience (`#timeline`) · Research · Lab · CV ·
Get in touch. (Drops Expertise, AI & ML, Skills, Credentials anchors.)

### Links to fix

- `lab/index.html` and `research/index.html` link to `/#aiml` → point to
  `/#projects`.
- `consulting/index.html` links to `#ai-transition` → still valid once the
  section lives on that page.
- `_includes/navigator.html` (`#about`, `#contact`) stay valid.
- CLAUDE.md folder notes and `llms.txt` updated where they describe
  homepage sections.

## Builder's calls (Claude's, Paul can overrule)

- Order on `/consulting/`: transition, then lifecycle, then principles,
  above the existing "Start with one task" CTA. The consulting page loads
  `main.js` (via `scripts:` front matter) if the wheel logic needs it.
- Testimonials: hidden by not rendering the include until any entry is
  `verified: true`, matching how Writing hides itself.
- Evidence on home: a `limit` parameter on the include so `/research/`
  is unaffected if it ever uses it.
- Work on a `claude/homepage-hub` branch; verify with a Jekyll build, the
  link check, and a re-measure of the page height in the browser.
