---
name: portfolio-design
description: Refine the coastal portfolio homepage, scene motion, typography, keyboard navigation and responsive layouts. Use for visual design work and interactive UI reviews in this repository.
---

# Portfolio design

Start with the visitor’s task. Can a hiring manager open a relevant case study, find the CV and reach Paul without scrolling the overview?

- Review the scene markup in `_includes/hero.html`, index in `_layouts/default.html`, atlas rules in `assets/css/main.css` and orthographic renderer in `assets/js/main.js`. Match the existing fonts and colour tokens. Check the alternate theme and font picker before adding a font.
- Keep pointer hit areas, visible labels and rendered landmarks aligned through the same projection. Test both ends of camera rotation, direct island taps and keyboard activation. Keep the text index accessible with JavaScript unavailable.
- Cache unchanged scenery. Verify ambient motion stops on pause, reduced-motion startup, hidden tabs and the open index. Camera controls must remain usable. Avoid render work when the scene is offscreen.
- Build with Jekyll and run `node scripts/link-check.js`. Exercise the actual rendered page at 320×568, 390×844, 667×375 and 1440×900. Check the longest project title and description, assistant overlap, Escape and return focus. At larger text sizes allow scrolling to preserve access.
- Report measured overflow, visible collisions and untested states. For a review, suggest the smallest correction and a way to reproduce each issue.
