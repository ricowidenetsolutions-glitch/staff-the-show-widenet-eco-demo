# Staff the Show — by WideNet Eco (Cloud9 hackathon demo)

**Play it:** https://widenet-ava-demo-e752cb.deed.page/staff-the-show.html
**Video:** https://youtu.be/nzAg-JjXlC4

Doors open in 60 seconds. Assign each verified worker to the role their
certification fits — Ava, the WideNet Eco secretary, coaches you. Match all
four workers before the clock ends; wrong matches cost 25 points.

WideNet Eco — The first and only full ecosystem, with the first and only secretary who helps fill out your paperwork and trains and coaches every worker, and does company analytics and demographics, for the entertainment business.

## Disclosure

The WideNet Eco Android prototype pre-dates this hackathon. Founder Rico
Lozano, a U.S. Marine Corps veteran, built it entirely on a phone over
16 months — thousands of hours. This repository contains ONLY the new
theme-specific demo feature built during the hackathon window (the
"Staff the Show" mini-game and its supporting demo pages). WideNet Eco is
pre-launch and not incorporated yet; Rico is entering as an individual.
No users, revenue, or signed agencies are claimed. All demo workers,
agencies, and numbers are fictional. No core prototype code, secrets, or
real data are in this repo.

## Run locally

Serve this folder over HTTPS (or `python3 -m http.server`) and open
`staff-the-show.html`. Mouse/tap or keyboard (Tab/Enter); no build step,
no dependencies.

## Tooling

Built with: HTML, CSS, JavaScript, IntelliJ IDEA 2026.3.2 (free core).

The Staff the Show mini-game was updated in IntelliJ IDEA 2026.3.2
(build IU-263.9005.84, free core, no subscription) on Linux on
Dec 31, 2026: the demo project was opened in the IDE, an accessibility
improvement was made to `staff-the-show.html` (visible keyboard focus
outline, `aria-pressed`/`aria-label` on worker and role buttons,
`aria-live` score/timer/roles HUD, and focus retention after each
re-render so keyboard play does not lose its place), the IDE's code
formatter was run on all 8 demo files, a whole-project code inspection
(Project Default profile) was run in the IDE, and the IDE-generated
`.idea/` project files are committed in this repository as evidence.
Junie and JetBrains Air were not used to build or update this demo.

## License

MIT — see `LICENSE`. The license covers this demo/mini-game feature only,
not the WideNet Eco core prototype.
