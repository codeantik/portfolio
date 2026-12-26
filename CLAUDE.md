# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start development server
npm run build    # Production build
npm run start    # Start production server
npm run lint     # ESLint check
npm run deploy   # Build with vinext and publish to Cloudflare Workers
npm run indexnow # Tell Bing and other IndexNow engines about changed pages, once they are live
```

There are no tests in this project.

## Environment Variables

A `.env` file is required. The contact form API route (`app/api/contact/route.js`) needs:

```
EMAIL_ADDRESS=   # Gmail address to send/receive contact form emails
GMAIL_PASSKEY=   # Gmail app password (not account password)
NEXT_PUBLIC_SITE_URL=   # live address, used for shared-link previews (needed at build time)
```

## Cloudflare

The live site is the Worker `portfolio` (`cloudflare.config.ts`, managed with the `cf` CLI). Merging into `main` publishes it by itself: Cloudflare Builds (settings on the Worker) runs `npm run build:cf` and `npx cf deploy --prebuilt`. `npm run deploy` does the same by hand. The build also carries over the script and style files of releases from the last 30 days (`scripts/keep-assets.mjs`), so pages that were open during a deploy keep working. It builds with vinext (`vite.config.ts`), which runs the same Next.js app on Workers; `npm run dev` and `npm run build` still use Next.js itself. The address is baked in at build time by the `build:cf` script, so change it there when the domain changes, and add the domain as `domains` in `cloudflare.config.ts`. `EMAIL_ADDRESS` and `GMAIL_PASSKEY` are Worker secrets; a deploy stops if they are missing. `public/.assetsignore` lists files that are not uploaded.

## Key libraries

| Library | Purpose |
|---|---|
| `next` 16, `react` 19 | App Router, Turbopack |
| `tailwindcss` 4 | Configured in `app/css/globals.css` (`@theme`), no config file |
| `framer-motion` | Entrances and self-playing scenes. Use `m.` (not `motion.`): `LazyMotion` in `helper/motion-root.jsx` loads the features later |
| `lenis` | Smooth scrolling, shares its clock with the 3D layer |
| `three` | Moon, fog, watchers and tarot cards (`helper/anime-stage.jsx`), loaded after the page. Import through `helper/three-parts.js` and add names there |
| `react-icons` | UI icons |
| `nodemailer` | Contact form email |

## Architecture

Next.js 16 (App Router) portfolio. All sections render on the root `/` route as stacked components in `app/page.js`; each project also has a static page at `/projects/<slug>` (`app/projects/[slug]/page.js`).

**Data layer** — all portfolio content lives as plain JS exports in `utils/data/`:
- `personal-data.js` — name, bio, links, contact info
- `projects-data.js` — project list with tools, repo URLs, demo URLs
- `project-stories.js` — the text of each project page, by slug. Take facts only from the project's own code and docs
- `skills.js` — `skillGroups` rows and `learningData` cards
- `experience.js`, `educations.js`, `certifications.js`, `soft-skills.js`, `secrets.js`

The downloadable resume is `public/Ankit_Singh_Resume.pdf`, built from `~/Personal/resume/resume.tex`; keep the data files in line with it.

To update portfolio content, only these data files need to change — no component edits required.

**Animation pattern** — `app/components/helper/fade-in.jsx` is a `"use client"` wrapper around `framer-motion`'s `whileInView`. Import it in any server component to add scroll-reveal without converting the whole component to a client component. The hero intro uses CSS animations in globals.css so it plays before hydration.

**Projects** — `projects/project-stack.jsx` (client) shows the first six entries of `projectsData` as tarot cards, with a button for any others (older ones are commented out in the data file). Order in the data file is the order on the page. Each card opens the project's page. Card art is keyed by project name in `project-art.jsx`. A new project needs a `slug`, a story and card art; the sitemap, `llms.txt` and structured data follow by themselves.

**Path alias** — `@/` maps to the project root (via `jsconfig.json`), so `@/utils/data/personal-data` resolves from anywhere.

**Theme** — a crimson moon over grey fog (Lord of Mysteries mood, original art). Colours are CSS variables in globals.css, used through Tailwind: `ink` (plum black), `paper` (lilac fog), `blood` / `blood-bright` (crimson; use the bright one for text on dark) and `gas` (absinthe, small signals only). Gold belongs to the mystic's eye and lens alone. Titles use Grenze Gotisch (`font-brush`, `helper/section-heading.jsx`), text uses Grenze.

**Section layouts** — the page is dark. `.fog-band` and `.moon-band` are full-width light and crimson sections, `.tarot` is the card frame (projects, portrait, learning cards), `.btn` the button. Neighbouring sections meet in rolling fog (`.fog-band` pseudo-elements) or on the curve of the moon. Prefer rules and type over boxed cards.

**Smooth motion** — animate only transform and opacity; avoid letter-spacing, filters or background-position on large elements. Nothing important is tied to scroll position: scenes start when they come into view and play by themselves. `motion-root.jsx` marks sections out of sight with `data-away`, which pauses their CSS animations, and exports `jumpTo()`; use it instead of `scrollTo`. `helper/eclipse.jsx` handles links to sections and to other pages of the site: lids close over the page, the jump and its loading happen in the dark, an eye opens with the chapter's name, and the lids part. Its `travel()` is also used by the back-to-top moon, which flies instead.

**The mystic** — a real 3D character, `public/art/mystic.bin` (a gzipped .glb, 0.9 MB, preloaded by `hero-character.jsx`), with `mystic-still.webp` as his picture until it loads and under reduced motion. On the live site `utils/still.js` serves that picture through Cloudflare image resizing (640 or 896 wide). `helper/mystic.jsx` runs him (pointer, dragging, blinking), `mystic-rig.js` loads the model and poses it (two-bone reach for the arms, `HANDS` lists where a hand can go), `mystic-tailor.js` fits his legs, sleeves and shoes to his head when it loads (points and joints together, so no new model file is needed) and shapes his fingers and the webs between them, `mystic-hair.js` grows the hair on top of his head, seen only while his hat is lifted (`crown` in the rig squeezes it under the hat), `mystic-look.js` is the shading, and `mystic-mind.js` picks what he does on his own. Send `mystic:act` with an act name to make him do something. His front wears the original painting: blinks, glances and the smirk move its paint in the shader, in pixels of the 896x1200 painting. Hair and coat sway in the vertex shader (`SWAY`), and any change of `near`, `x` or `spin` makes him take real steps: `walk()` in the rig locks each foot to its spot in the scene until it swings, so move him at walking speed (`stride`) or he will run. Movement goes through `damp()` springs, never straight to a value. `open` parts his lips (and drops his jaw) and `talk` moves them without a voice. `smirk` (below 0 frowns), `grin`, `sad`, `brow`, `wide`, `squint`, `wink` and `pucker` are the rest of his face. `TICS` in `mystic.jsx` are the small gestures that happen by themselves. The Blender file and its build scripts are in `~/Personal/portfolio-art/mystic-3d/` (`layers3.py` cuts the paint, `detail.py` paints the coat front and gloves, `build3.py` shapes him to the painting's outline and `slim_` then narrows the frame to suit the head; hands, legs and skeleton: VRoid CC0 model). A changed model needs a new still. `helper/walker.jsx` is the walk cycle in the footer, and `helper/fade-in.jsx` the entrance of content.

**The trick** — `hero-section/hero-character.jsx` runs it once per visit and from its button, about 43 seconds: the lights go down, he walks slowly out of the fog with his head bowed and his face in the shadow of his hat (`veil`), stands still, takes the brim, lifts his face into the light and opens his eyes (`MARKS.raise`), and only then speaks; he breaks the glass in three blows and leans out through it, opens his pocket watch (`helper/watch.js`), shouts "It's time!" on the stroke of twelve, lifts his hat to let a ring of cards out, tips it in farewell and burns away, and small things from his world rain down (`hero-section/shower.js`, one canvas prepared at the start and removed at the end). `MARKS` in `mystic-mind.js` holds the timing for everything; the big moments and his steps sit on the beat of the score (`beat(n)`, 975 ms apart). `LANDINGS` says when each foot comes down and `march()` drives his legs from the clock, so they cannot drift from the soundtrack; change it together with `STEPS` in `mix.py`. `frame()` in the rig keeps his hat below the top of the screen (or the nav outside the show) by moving the camera's projection, and `full` holds him in the picture from hat to shoes at the start of the walk. `steady` keeps his face square to the visitor, whatever the pointer does. `lampsAt` gives the light on his two sides as he walks past the lamps, for both the shader (`lamps`) and the glow on the page (`.trick-lamp`). `trickPose` is one sum of slow overlapping curves (`soft`, `during`): keep it free of branches that jump. While `data-lit` is set, `.canvas-lead` in globals.css grows past his frame; that switch happens while the stage is black. `hero-section/trick.jsx` moves the cards, the dark, the glass, the lettering and the smoke.

**Sound** — the show has one soundtrack, `public/sound/show.m4a`: his voice, his steps, the effects and the score, mixed beforehand by `~/Personal/portfolio-art/voice/mix.py` (his lines are acted by Chatterbox, MIT, in a voice modelled on a blend of two Kokoro voices, with a whisper that trails behind the words as an echo; models in `portfolio-art/dl/`; steps, glass, breaths and laughs are CC0 recordings, the laughs raised to the pitch of his voice (about 100 Hz), listed in `SOURCES.md` there). To re-record a line: `act.py` first acts a short speech in the mood of that line (`moods/`), because the engine copies the manner of its sample, and then makes takes from it; `drama.py` measures how much is acted, `hear.py` checks that every word is understood, and `CHOSEN` in `perform.py` names the ones used. `perform.py` finds the time of every sound by comparing a take with a timed reading. `helper/sound.js` starts the track at the point the animation has reached, then keeps measuring what is really heard (`keep`) and rejoins when it is more than 30 ms off, as with wireless headphones. The script holds the time of every step and cue, so remix after changing `MARKS` or the walk (Python 3.12 with `kokoro-onnx scipy soundfile pyworld 'setuptools<81'`; `act.py` and `hear.py` use `dl/acting`). It writes the sound files, his lips (`helper/voice.js`) and `SPOKEN` in `mystic-mind.js`, which says when each line begins, straight into this project. The lips come from the time of every spoken sound: `open`, `round`, `wide`, `press` (m, b, p) and `bite` (s, z, t), listed in `SHAPES` in `perform.py`. Sound is always on, but most browsers stay silent until the first click or key press; the soundtrack then joins in at the right moment. Outside the show only his footsteps sound, from `steps.m4a` (one recorded step every half second, left and right in turn), triggered by `walk()` in the rig (`onStep`).

**The film** — `homepage/film/` plays a film of about two minutes in which Ankit walks through his resume in the first person, from `public/film/` (HEVC in two sizes, H.264 for browsers without it, each under Cloudflare's 25 MiB limit). It is an introduction, not an advert: plain talk, dry jokes, and no claim that is not in the resume or the data files. `scripts/launch-video/` makes it: `index.html` draws every frame as a function of time, `desk.js` is the 3D desk (the real resume PDF, a pencil, notes, a tablet) filmed with a real lens blur, `mystic.js` lets this site's own rig act, `voice.json` holds the lines and their takes, `score.js` the music and effects, `screens/` captures of the live projects and the resume (`capture.mjs`, not in git). The pencil finds its lines by their text (`find("half of Phase 2")`), so a changed resume moves the marks or stops the render with the phrase that is gone. Everything follows the voice, down to single words: after a change run `uv run --script voice.py <id>`, `swift words.swift` (when each word is said, into `words.json`) and `node render.mjs` (needs Playwright and a Mac). `node render.mjs 12.5 40` saves stills of those seconds. Raise the version in `homepage/film/index.jsx` with every new film, since browsers keep the files for a week. To use a real voice, put recordings in `voice/<id>.wav` and run the last two; then drop the line about the AI voice.

**Hands and cloth** — a free arm hangs from the shoulder and swings as a pendulum, with the forearm a moment behind (`reach()` in the rig). When a hand is given a new place it keeps its momentum (`arm.off`), and wrist and fingers trail behind it (`arm.drag`). A wrist bends about 60 degrees at most, fingers relax on the way to a new place and close from the little finger. Free hands ride on his words (`stress`) and close on them (`clutch`). A place in `HANDS` with `grip` holds the hat: the gap between thumb and fingertips is measured in the hand itself and laid on the brim, so the contact survives changes to the model. The coat is a loose spring (`cloth`), pushed open by his knees (`knees`) and lifted by his breath (`chest`), applied in the vertex shader from each point's resting place (`rest`).

**What floats** — four motifs, one per place: the watchers (eyes, in the 3D layer) in dark sections, and `helper/drift.jsx` for loose letters (contact), threads of fate (certifications) and moths (footer). Each stops while off screen. Each is built just before it first comes into view.

**Starting up** — the 3D scenes are prepared in small pieces (`helper/breathe.js`), so a phone can still scroll and tap meanwhile. Put `await breathe()` between any new heavy steps there.

**Secrets** — `helper/secret.jsx` makes a drawn object answer when touched; the lines are in `utils/data/secrets.js` and `helper/secrets.jsx` counts them (localStorage) and shows the final card. The footer states the number of secrets.

**3D layer** — `helper/anime-stage.jsx` runs one WebGL canvas behind the page and is directed by DOM attributes, listed at the top of that file: `data-night`, `data-moon`, `data-rest`, `data-nudge` and `data-storm` (`homepage/card-scene.jsx`). The watchers are the eyes that follow the pointer. With reduced motion or no WebGL it stays off and the SVG scenery in `helper/night.jsx` shows instead.

**Contact form flow** — `ContactForm` (client component) POSTs to `/api/contact`, which uses Nodemailer with Gmail SMTP to send the message to `EMAIL_ADDRESS`.

**Search and sharing** — title, description and social tags are in `app/layout.js`, structured data in `app/page.js`, plus `app/sitemap.js`, `robots.js`, `manifest.js`, `opengraph-image.png` and `llms.txt/route.js` (the portfolio as plain text, built from the data files). All addresses come from `utils/site.js`, along with `UPDATED`, the date search engines are given: move it when the content changes. The `kind` of a project story finishes its page title. Icons: `app/icon.svg` is the source of `favicon.ico`, `apple-icon.png` and `public/icon-*.png`.
