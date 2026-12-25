# Portfolio review and design decisions

## What a visitor should be able to do

A hiring manager can inspect a technical decision, a client can try the software and a peer can find public source code. Keep the island scene as one way into the work. Make each route available through ordinary links as well.

| Observation | Change in this portfolio |
| --- | --- |
| [Brittany Chiang](https://brittanychiang.com/) presents selected projects and a separate archive. [Bruno Simon](https://bruno-simon.com/) uses an explorable world and documents how it was made. | Keep the islands and full index. Put Apps in the main menu, homepage shortcuts and quick search. |
| [Frontend Mentor](https://www.frontendmentor.io/articles/full-stack-project-ideas) recommends working demos and explaining technical decisions. [SOLTECH](https://soltech.net/what-do-hiring-managers-actually-look-for-in-a-github-portfolio/) emphasises explaining the value of the work. | Give each app a task to try. Separate the launch, case study and public source links. Lead each case study with a problem Paul tackled. |
| [Feedback on a developer portfolio](https://www.reddit.com/r/webdev/comments/1czpeo7/frontend_dev_portfolio_review/) favours actual project imagery. [Another review](https://www.reddit.com/r/webdev/comments/1lm6nyh/feedback_request_portfolio/) recommends clickable projects with more detail available. | Use existing product screenshots, labelled actions and a short list of questions or tasks for each project. Keep the full story available. |

These are design precedents, practitioner advice and individual opinions. They do not establish a conversion rate or an ideal page length. Evaluate the design with real visitors by asking them to open a demo, find the forecasting audit and locate the CV without guidance.

## Evidence and maintenance

- The first-person introductions and chapter targets in `_data/project_paths.yml` correspond to the posts with the same permalink slug under `_posts/`. Preserve heading IDs when editing. The water model audit, the Voice pilot, the CRM test count and the ticket pricing bug all come from the relevant case studies. The two Aurora projects use synthetic data.
- `_data/apps.yml` looks up launch, case study and source links in `_data/projects.yml` by project title. Riverwatch NI has its own [external study](https://mcneillium.github.io/riverwatch-ni/case-study.html). Voice and the CRM use the local demos. Leonida Life uses its own domain as recorded in the existing showcase. Keep the companion dashboard separate from Voice demo sessions.
- Lab prompts reflect the controls in the existing demo includes. Research questions correspond to the four studies in `research/index.html`. They preserve the distinction between experiments and established outcomes.

## Local checks

Edge at 320 × 568, 390 × 844, 667 × 375 and 1440 × 900 showed no page-level horizontal overflow in the 12 chapter readers. All 36 shortcuts reached visible targets. The Apps, Lab, Research and homepage checks also covered 1151 × 700. With scripting disabled, all four app entries, all five Lab sections and the Voice case study text were visible.

For the same 12 articles, median document height at 1440 × 900 was 912 pixels for the overview and 5,662 for Read all. At 390 × 844 it was 1,306.5 and 6,983.5. These compare the two modes using local assets, not a measured change in visitor behaviour. The hosted app URLs responded to HTTP checks. External model services and complete in-app workflows were outside that check.
