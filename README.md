<div align="center">

# ClearEq

**Hear the structure of an algebra equation, explore it part by part, and check every step you write.**<br>
For blind and low-vision students — with your own screen reader or ClearEq's voice, in English or Bahasa Indonesia.

[![Live demo](https://img.shields.io/badge/live%20demo-cleareq.vercel.app-1e40af)](https://cleareq.vercel.app)
![WCAG 2.2 A/AA automated checks](https://img.shields.io/badge/axe--core%20WCAG%202.2%20A%2FAA-0%20violations-0f5c2e)
![No AI at runtime](https://img.shields.io/badge/runtime-rule--based%2C%20no%20AI-454a53)

[**Try it live**](https://cleareq.vercel.app) · [How to verify](#verify-in-two-minutes) · [Evidence](#evidence-what-is-tested-and-what-is-not) · [Limits](#limits)

<img src=".github/readme/landing.jpg" alt="ClearEq landing page: a flat reading of an equation on the left, and three look-alike equations to choose from on the right." width="860">

</div>

## The barrier

> A blind or low-vision Grade 10 student wants to do tonight's algebra worksheet, but the equations arrive as a PDF, a Word file or an image. Her screen reader says "graphic", or reads flat text with no boundaries — so `(x² + 3x)/(x − 1)` and `x² + 3x/x − 1` sound the same. When she types an answer, nothing tells her that one missing parenthesis changed its meaning.

NVDA with MathCAT reads math very well — but only when the math is MathML, and only on Windows. Reading is also only half the job: students have to **write** algebra and know whether each step still holds.

**Who types the math?** A teacher, parent or classmate types or pastes each equation once — like a calculator (`x^2`, `(x+3)/(x-1)`) or as LaTeX from an equation editor. From then on the student reads, explores and solves alone, with their own screen reader, online or from one offline file.

### Before and after

| | What the student hears |
|---|---|
| **Before** (structure lost) | "x 2 plus 3 x x minus 1 equals 2" — the same words for three different equations.<br>*Shown in the app as a labelled simulation until our real NVDA recording of a Word-made PDF replaces it.* |
| **After** (ClearEq) | "start fraction, x squared plus 3 x, over, x minus 1, end fraction, equals 2" — and she can move into the numerator, the denominator or one term with the arrow keys or on-screen buttons. |
| **Writing** | She types `2x - 1/3 = x + 2` and hears "2 x minus, start fraction, 1, over, 3, end fraction, equals x plus 2", then *"Not equivalent. The previous line is true for x = −7, but this line is true for x = 2.3333 … Without parentheses, only the term right next to the slash is in the fraction."* |

## What it does

| | |
|---|---|
| **Before / After** | A ten-second quiz: listen to a flat reading, guess among look-alikes, then compare with ClearEq's reading. |
| **Practice** | A structure explorer (MathML with a moving highlight, transcript, keyboard tree and on-screen buttons) and a workpad that reads back every line, checks it against the previous one, and saves the work as text. |
| **Two output modes** | *I use a screen reader*: ClearEq stays silent and announces through one live region. *Speak for me*: the device voice reads aloud, `Esc` stops it. |
| **Hints** | Stuck? *Hint* names one strategy for the line you are on — clear the fraction, open the brackets, collect the x terms, move the number, divide — never the answer. |
| **Offline worksheets** | A teacher picks tasks or types their own; ClearEq builds one HTML file (≈ 46 KB) with the same reader, checker and hints, which runs with no internet. |
| **Comfort** | English or Bahasa Indonesia speech (Indonesian terms follow MathCAT), verbose or brief, light or dark theme (text contrast ≥ 7:1), text size up to 150 %. |

<p align="center">
  <img src=".github/readme/practice.jpg" alt="Practice view: the numerator of (2x − 1)/3 is highlighted and read as '2 x minus 1'; the workpad shows a step typed without parentheses and how it actually reads." width="640">
  <img src=".github/readme/mobile.jpg" alt="The same explorer on a 390-pixel phone screen." width="190">
</p>

## Verify in two minutes

No account, no personal data, nothing to install.

1. Open **[cleareq.vercel.app](https://cleareq.vercel.app)** → answer the quiz, or press *Just show me the answer*.
2. Pick an output mode at the top: *I use a screen reader* or *Speak for me*.
3. **Practice** → explore with `↓` in · `↑` out · `→` next · `←` previous · `Home` · `Space` repeat · `O` overview · `V` verbose/brief, or the buttons.
4. In the **Workpad**, type `2x - 1/3 = x + 2` and press **Check step**; press **Hint** if you are stuck; then try `2x - 1 = 3x + 6` and `x = -7`.
5. **Offline** → download the worksheet, turn off your connection, open the file.
6. **Evidence** → what is tested automatically, and what still needs real devices and people.

## Evidence: what is tested, and what is not

| Check | Status |
|---|---|
| 224 unit tests — look-alike equations never sound the same (13 sets, both languages, both verbosities) while they *do* collide when read flat; every quiz item is fair; next-step hints never give the answer; evaluator matched against mathjs; 2,000 random inputs never crash the parser | ✅ automated (`npm run verify`) |
| 22 Playwright checks — axe-core WCAG 2.2 A/AA on every view (light, dark, 375 px, Indonesian + screen-reader mode), keyboard-only flagship loop, hints, no synthetic voice in screen-reader mode, offline file with zero network requests | ✅ automated (`npm run verify`); also run against the live site |
| NVDA (Windows) and TalkBack (Android) on real devices, feature by feature | ⏳ pending — [`evidence/at-matrix.md`](evidence/at-matrix.md) |
| Real "before" transcript of a Word-made PDF | ⏳ pending — [`evidence/before/`](evidence/before/) |
| Sessions with blind and low-vision students and a special-education math teacher | ⏳ recruiting — [`evidence/outreach.md`](evidence/outreach.md) |

Automated checks find only part of the barriers; pending items are never estimated.

## How it works

```mermaid
flowchart LR
  In["Typed math<br/>AsciiMath or LaTeX subset"] --> P["Parser + scope guard"]
  P --> T["One syntax tree"]
  T --> M["MathML<br/>(for the learner's screen reader)"]
  T --> S["Speech EN / ID<br/>verbose or brief"]
  T --> N["Structural navigation"]
  T --> C["Step checker<br/>counterexample + hints"]
  S --> O{"Output mode"}
  O -->|screen reader| L["One live region"]
  O -->|speak for me| V["Device voice + transcript"]
  T --> F["Offline HTML file"]
```

Everything runs in the browser with rule-based code — no AI at runtime, no backend, no tracking. Simplify steps are compared at five or more test values; linear-equation steps are compared by their solutions.

## Run it locally

```bash
npm install
npx playwright install chromium   # once, for the end-to-end tests
npm run dev                       # http://localhost:5173
npm run verify                    # offline build, type-check, unit tests, build, Playwright + axe
```

Run the same end-to-end suite against the live site: `BASE_URL=https://cleareq.vercel.app npx playwright test`.

```
src/engine/    parser, MathML, speech, navigation, evaluator, step checker (+ unit tests)
src/offline/   self-contained worksheet runtime and file builder
src/views/     Before/After, Practice, Offline, Evidence
src/components Explorer, Workpad, MathView
e2e/           Playwright journeys and axe-core scans
evidence/      templates for real-device and human testing
```

## Limits

- Algebra only: + − × ÷, fractions, powers, square roots, parentheses, = < > ≤ ≥. Anything else gets an honest message in both languages, never a crash.
- The step checker covers simplifying expressions and solving linear equations in one variable.
- No photo or PDF import, on purpose: a silently misread exponent is unsafe for a blind learner.
- Voices come from the device; without an Indonesian voice, the Indonesian transcript is still shown.
- TalkBack support for MathML is being tested, not assumed.

## Prior art (credited, not "beaten")

- **[MathCAT](https://daisy.github.io/MathCAT)** (DAISY; built into NVDA 2026.1) — navigation conventions and Indonesian vocabulary. MathCAT reads MathML; ClearEq turns typed worksheet math into MathML and adds writing and checking.
- **MathJax accessibility explorer / Speech Rule Engine** — verbose/brief speech and synchronized highlight.
- **[Mathshare](https://mathsharedev.benetech.org/about)** (Benetech, continued by Chakshumathi) — step-by-step work with notes.
- **EquatIO** (Texthelp) — multimodal math input; commercial.

## Credits

Built for **AccessED Hacks 2026** (December 2026). All practice content is synthetic; no learner data is collected. Libraries: React, Vite, TypeScript, Vitest, Playwright, axe-core; mathjs in tests only; Atkinson Hyperlegible Next font (Braille Institute, OFL). AI assistance (Claude) was used for research, code and tests; results are reviewed and verified by the author.
