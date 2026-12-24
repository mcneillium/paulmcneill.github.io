# CLAUDE.md

Guidance for future Claude sessions working on this repository.

## Project

`paulmcneill.github.io` — Paul Martin McNeill's personal portfolio. Jekyll site,
served by GitHub Pages at https://paulmartinmcneill.com.

## Goals

The site exists to **convert visitors** — recruiters, prospective clients,
postgraduate admissions tutors, collaborators — into a meaningful next step
(email, LinkedIn connection, GitHub follow, CV download). It is not a blog,
not a CMS, and not a playground for animation libraries. Treat every change
through that lens: does it make a credible reader more likely to act?

## Homepage scope

Since December 2026 the homepage opens on one interactive coastal scene
(`hero.html`): projects, research, Lab, contact, experience and about are
places in it. The detail sits below in the portfolio index, as collapsed
`<details>` groups in `_layouts/default.html`: projects, system
walkthroughs, expertise and three evidence cards, about, timeline and
credentials, testimonials. Client-facing sections live on `/consulting/`;
research detail on `/research/`; skills on `/cv/`. Before adding a homepage
section, ask whether it helps a hiring manager decide, and whether a
sub-page already covers it. How the sections were first split up:
`docs/superpowers/specs/2026-12-11-homepage-hub-design.md`.

## Audiences (in priority order)

1. **Hiring managers** for AI / ML engineering and full-stack roles.
2. **Prospective clients** for freelance or short-term consultancy.
3. **Postgraduate admissions** (M816 Data Management is in progress; further
   study is plausible).
4. **Peer collaborators** in AI/ML, healthcare tech, accessibility, NHS
   transformation work.

## Stack

- Jekyll **3.10** (pinned by the `github-pages ~> 232` gem).
- Pure CSS (custom properties, grid, `clamp()`, no Tailwind, no PostCSS).
- Vanilla ES2017+ JavaScript (no frameworks, no build step for JS).
- Liquid templating only.
- No JavaScript framework. No bundler. No SSR — Jekyll outputs static HTML.

## Folder structure

```
_config.yml             site config + profile
_data/
  projects.yml          homepage bento grid source of truth
  credentials.yml       certifications + memberships
  testimonials.yml      placeholder until verified
  principles.yml        How I Work (drum faces + proof links)
  lifecycle.yml         delivery stages on the lifecycle dial
  transition.yml        From cloud to AI pitch (then/now rows, proof)
  skills.yml            tier-based skills (no % bars)
_includes/
  head.html             SEO, OG, JSON-LD, fonts, favicons
  nav.html              fixed nav with availability pill
  hero.html             interactive coastal scene (canvas logic in main.js)
  workbench.html        system walkthroughs (homepage index)
  marquee.html          icon + text scrolling band (not rendered on home)
  expertise.html        3 capability cards
  projects.html         12-col bento, driven by _data/projects.yml
  ai-ml.html            numbered AI/ML showcase (not rendered on home)
  skills.html           skill tiers (not rendered on home; /cv/ covers it)
  transition.html       From cloud to AI: business pitch (on /consulting/)
  lifecycle.html        pinned scroll dial: delivery stages (/consulting/)
  principles.html       pinned 3D scroll drum: How I Work (/consulting/);
                        both are a plain list on <768px, short screens
                        and reduced motion; wheel logic in main.js
  about.html            photo + text
  github-activity.html  ghchart.rshah.org embed
  credentials.html      cert/membership badges
  writing.html          blog strip (filters posts where type==blog)
  testimonials.html     social proof (all five verified, Nov 2026)
  videos.html           YouTube lite-embed strip
  contact.html          social/email pill links
  footer.html
  picture.html          <picture> partial (WebP source + fallback)
  icon.html             inline SVG with class injection
  ml-demo.html          TF.js sentiment demo (rendered on /lab/)
  agent-visualiser.html agent workflow animation (rendered on /lab/)
  voice-playground.html Voice AAC board + the app's real prediction engine
                        (AAC case study and /lab/)
  voice-agent.html      live ElevenLabs voice assistant, loaded on click (/lab/)
  listen.html           recorded narration player + transcript
                        (_data/narration.yml)
  explainers.html       self-hosted explainer videos + transcripts
                        (_data/explainers.yml; home, AAC, research, Lab)
  architecture/         per-project SVG diagrams (currently aurora.html)
  icons/ui/             Lucide + brand SVGs
  icons/tech/           Devicon + Simple Icons
_layouts/
  default.html          home
  post.html             rich case study (impact, shields, gallery, lightbox)
  page.html             standalone page with nav + footer (used by /lab/)
  blank.html            CV + 404
lab/index.html          /lab/ — live demos page (TF.js, Voice board, voice
                        assistant, agent visualiser)
research/index.html     /research/ — four studies (the flood study has its held-out
                        results; the leak repair study is a first look)
demos/                  built Voice app (Expo web) and caregiver dashboard
assets/
  css/main.css          single stylesheet
  js/main.js            single bundle
  js/hero-3d.js         hand-rolled WebGL hero particle field (zero deps)
  js/voice-engine.js    GENERATED from the Voice app repo by
                        scripts/build-voice-engine.mjs; do not hand-edit
  audio/                ElevenLabs narration + Voice board phrases (mp3)
  video/explainers/     720p explainer videos + title-card posters, built
                        in McNeillium_AI/explainers (set youtube: in
                        _data/explainers.yml once a video is public)
  third-party/          pinned, self-hosted third-party code (MIT widget).
                        Never name a folder vendor/: .gitignore and GitHub
                        Pages both drop it.
  icons/                duplicate of _includes/icons (for direct img refs)
  textures/             noise.png + dot-grid.svg
  img/                  og-image.png, og-image-project.png, og-image-lab.png
  favicon/              favicon set + site.webmanifest
img/
  about/                photos
  certs/                cert badges
  portfolio/            project hero + gallery folders (aurora/, aac-ai/, pscs/)
cv.html                 /cv/ public CV, data in _data/cv.yml (employer and
                        client unnamed; email and links only; print to PDF)
404.html
llms.txt                /llms.txt, a Markdown map of the site for AI assistants,
                        generated from _data (projects, foundations, cv, profile)
scripts/
  optimize-images.js    generate .webp + thumb.webp siblings via sharp
  generate-assets.js    noise, dot-grid, OG images, favicon set
  link-check.js         post-build internal-link audit
docs/                   docs (this file's siblings)
```

## Development commands

```bash
# Local dev (Pages-equivalent toolchain)
bundle install
LANG=C.utf8 bundle exec jekyll serve --livereload
# or, if jekyll isn't on PATH:
LANG=C.utf8 vendor/bundle/ruby/3.3.0/bin/jekyll serve --livereload

# One-shot build
LANG=C.utf8 bundle exec jekyll build

# Image optimisation (run after adding new images to img/)
npm install
npm run optimize:images        # generates .webp + -thumb.webp siblings

# Visual asset regeneration (favicons, OG images, noise, dot grid)
node scripts/generate-assets.js

# Link / image existence check (after a build)
node scripts/link-check.js
```

The `LANG=C.utf8` prefix is needed locally because Jekyll 3.10's
sass-converter trips on UTF-8 source on a US-ASCII Ruby. GitHub Pages
runs with UTF-8 by default — no env needed there.

## Styling conventions

- One stylesheet, hand-written, in `assets/css/main.css`. No SCSS, no Tailwind.
- All colours, fonts, spacing, easing live in `:root` custom properties.
- Sections use BEM-ish naming: `.proj-card`, `.proj-card__media`, etc.
- Mobile-first where it makes sense. Breakpoints at **600px**, **768px**, **900px**.
- Container max-width is **1280px** via `--max-w`.
- Easing curves: `--ease-out` for surfaces, `--ease-spring` for buttons.
- Reduced-motion: every keyframe / transition that's not essential is
  cancelled inside the `@media (prefers-reduced-motion: reduce)` block.
  When adding motion, add a fallback there.

## Asset rules

- **Never** ship a raw image without running `npm run optimize:images` first.
  WebP siblings are what `<picture>` actually serves; originals are fallback.
- Refer to images via `{% include picture.html src=... %}` whenever possible.
- Tech / brand logos: bundle locally in `_includes/icons/tech/` (and copy to
  `assets/icons/tech/`) — never hot-link from a CDN at runtime.
- Reference UI icons via `{% include icon.html name="x" %}`. Don't paste raw
  SVG into templates unless it has bespoke geometry (architecture diagrams).
- **Never** introduce stock images of people, dashboards, or "AI". Use real
  screenshots of your work or styled placeholder gradients.
- **Never** leave an `@`-prefixed token (e.g. `@license`, `@author`) in a
  bundled SVG file. The `jekyll-mentions` plugin (auto-loaded by the
  github-pages gem) treats `@token` as a username mention, parses the
  rendered HTML to inject a link, and re-serialises through an HTML5
  parser — which silently lowercases SVG attributes
  (`viewBox` → `viewbox`, `linearGradient` → `lineargradient`,
  `gradientTransform` → `gradienttransform`) and breaks every SVG icon
  rendered as inline HTML. Lucide SVGs ship with a license comment
  containing `@license`; strip it before adding new ones. There's a
  one-liner near the top of `scripts/optimize-images.js` to do it
  defensively if needed.

## SEO rules

- `_includes/head.html` already emits canonical, OG, Twitter Card, and
  JSON-LD (Person on home, Article on case studies). Don't duplicate.
- Page title is `{page.title} | Paul McNeill` for sub-pages, full slogan
  on home.
- OG image defaults: `/assets/img/og-image.png` for non-posts,
  `/assets/img/og-image-project.png` for posts. Override per-page with
  `og_image:` frontmatter.
- Don't keyword-stuff. The brief is to support natural searches for
  "Paul Martin McNeill", "AI engineer Northern Ireland", and similar.

## Accessibility rules

- Skip-link is the first focusable element on home and post layouts.
  Don't break it.
- Mobile menu must trap focus (already implemented in `main.js`).
- Lightbox must restore focus on close (already implemented).
- `:focus-visible` outline is non-negotiable. Don't override with
  `outline: none` without providing a replacement.
- All decorative SVGs need `aria-hidden="true"`. The `icon.html` partial
  injects this automatically.
- Colour contrast minimum: 4.5:1 for body text. The `--text-faint`
  (#6b6b73) on bg is borderline at small sizes — only use it for mono
  micro-labels.

## Performance rules

- One CSS file, one JS file, no third-party scripts at runtime.
- All images go through `<picture>` with WebP source.
- Below-fold media uses `loading="lazy"` and `decoding="async"`.
- Above-fold media uses `loading="eager"` and `fetchpriority="high"`
  (currently only the post hero).
- Same-site links are prerendered on hover through the Speculation Rules API
  (injected at the end of `main.js`; the CSP allows it with
  `'inline-speculation-rules'`). Give a link `data-no-prerender` if its page
  must not load early; `/demos/`, `/assets/` and file links are already left out.
- Page changes cross-fade with `@view-transition` (end of `main.css`), off
  under reduced motion. The nav has `view-transition-name: site-nav`; keep
  that name unique on every page.
- Don't add a service worker — silent stale-cache bugs aren't worth it
  on a content-light site.

## Content rules

- **No invented facts.** All metrics, dates, employers, certifications,
  membership statuses must trace to repo evidence (CV page, post
  bodies, _data files) or a verified source. If a number is uncertain,
  tag it `# TODO: REPLACE` (data files) or `<!-- TODO: REPLACE -->`
  (HTML).
- Avoid generic copy ("passionate developer", "innovative solutions").
- Specific > vague. Replace "many years" with the actual number.
  Replace "various dashboards" with named projects.
- Prose voice: confident, direct, technical-but-readable. British
  English (Paul is in NI). "ise" not "ize".

## Git workflow

- `main` is what GitHub Pages serves. Treat it as production.
- Use feature branches for substantial work (`feature/...`,
  `claude/...`). Merge via fast-forward when the branch is small and
  reviewed; squash for noisy histories.
- Don't commit `_site/`, `vendor/`, `node_modules/`, `package-lock.json`,
  or generated `Gemfile.lock` to feature branches without reason.
- Commit messages: imperative subject, body explains WHY (not WHAT).

## Testing

- `node scripts/link-check.js` after every build is the lowest-bar QA.
- See `docs/qa-checklist.md` for the full pre-publish checklist.
- No JS test runner. The codebase is small enough that human review +
  link check is the bar.

## Deployment

GitHub Pages auto-builds from `main` on push. There are no preview
environments and no staging. One Action (`.github/workflows/site-check.yml`)
builds the site and runs the link check on every pull request and on pushes
to `main`; it checks only and deploys nothing. If the build breaks, the site
silently keeps serving the last successful build — check the
"Pages" tab in the repo for build errors.

## Known issues / live TODOs

See `docs/content-gaps.md` for content TODOs and
`docs/portfolio-roadmap.md` for prioritised next steps.

Highlights:

- **Fixed July 2026: post URLs** — every post now has an explicit
  `permalink:` (`/projects/:slug/` or `/writing/:slug/`) plus a
  `redirect_from:` stub for its old dated/space-containing URL.
  jekyll-redirect-from must stay listed in `_config.yml` `plugins:`
  or the stubs silently vanish.
- **Legacy project posts** (`_posts/*.markdown`, `_posts/ai/`) now use
  `layout: post` but their bodies are thin. Flesh them out with real
  detail when available.
- **ElevenLabs**: narration and the Lab voice assistant are documented in
  `docs/demos.md`. The assistant answers from
  `workers/voice-agent/knowledge.md`; re-upload it to ElevenLabs when facts
  change. The text assistant's knowledge base
  (`workers/portfolio-bot/knowledge-base.json`, `npm run build:kb`) is
  bundled into the Cloudflare Worker, so it only goes live after
  `npx wrangler deploy` from `workers/portfolio-bot` (Paul's Cloudflare login).
- **Two blog posts are unpublished** (`published: false`, November 2026)
  until they are rewritten from real project work. The Writing strip on
  the homepage hides itself while no `type: blog` post is published.
- **Impact metrics on three projects** (Aurora, AAC, CRM-Industrial)
  are illustrative — flagged in frontmatter with `# TODO: REPLACE`.

## Agents / skills

See `docs/agents.md`. The repo doesn't ship Claude agent definitions
as files — that doc describes the personas and when to invoke each.

## Future roadmap (compressed)

See `docs/portfolio-roadmap.md` for the full version.

- Replace placeholder content with verified copy
- Add 2 more architecture diagrams (AAC, Healthcare HCMS)
- Migrate post `category:` values to kebab-case to remove URL spaces
- Trim ~8 MB of unused legacy images (audit list in
  `docs/missing-assets.md`)
- Optional GitHub Actions: link-check on every PR, Lighthouse CI
