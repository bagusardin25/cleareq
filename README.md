<div align="center">

# ClearEq

**Hear the structure of an algebra equation, explore it part by part, and check every step you write.**<br>
For blind and low-vision students — with your own screen reader or ClearEq's voice, in English or Bahasa Indonesia.

[![Live demo](https://img.shields.io/badge/live%20demo-cleareq.vercel.app-1e40af)](https://cleareq.vercel.app)
[![Demo video](https://img.shields.io/badge/demo%20video-2%3A40%2C%20captioned-15171c?logo=youtube&logoColor=white)](https://youtu.be/pr1cRGwU7oA)
![WCAG 2.2 A/AA automated checks](https://img.shields.io/badge/axe--core%20WCAG%202.2%20A%2FAA-0%20violations-0f5c2e)
![No AI at runtime](https://img.shields.io/badge/runtime-rule--based%2C%20no%20AI-454a53)
[![License: MIT](https://img.shields.io/badge/license-MIT-1e40af)](LICENSE)

[**Try it live**](https://cleareq.vercel.app) · [**Watch the demo**](https://youtu.be/pr1cRGwU7oA) · [Screenshots](#screenshots) · [Verify in two minutes](#verify-in-two-minutes) · [Evidence](#evidence-what-is-tested-and-what-is-not) · [Limits](#limits)

<img src=".github/readme/landing.jpg" alt="ClearEq landing page: a flat reading of an equation on the left, and three look-alike equations to choose from on the right." width="860">

</div>

## The barrier

> A blind or low-vision Grade 10 student wants to do tonight's algebra worksheet, but the equations arrive as a PDF, a Word file or an image. Her screen reader says "graphic", or reads flat text with no boundaries — so `(x² + 3x)/(x − 1)` and `x² + 3x/x − 1` sound the same. When she types an answer, nothing tells her that one missing parenthesis changed its meaning.

NVDA with MathCAT reads math very well — but only when the math is MathML, and only on Windows. Reading is also only half the job: students have to **write** algebra and know whether each step still holds.

**Who types the math?** A teacher, parent or classmate types or pastes each equation once — like a calculator (`x^2`, `(x+3)/(x-1)`) or as LaTeX from an equation editor. From then on the student reads, explores and solves alone, with their own screen reader, online or from one offline file.

### Before and after

| | What the student hears |
|---|---|
| **Before** — structure lost | "x 2 plus 3 x x minus 1 equals 2" — the same words for three different equations.<br><sub>Shown in the app as a labelled simulation until our real NVDA recording of a Word-made PDF replaces it.</sub> |
| **After** — ClearEq | "start fraction, x squared plus 3 x, over, x minus 1, end fraction, equals 2" — and she can move into the numerator, the denominator or one term with the arrow keys or on-screen buttons. |
| **Writing** | She types `2x - 1/3 = x + 2` and hears "2 x minus, start fraction, 1, over, 3, end fraction, equals x plus 2", then: *"Not equivalent. The previous line is true for x = −7, but this line is true for x = 2.3333 … Without parentheses, only the term right next to the slash is in the fraction."* |

## Demo video

<a href="https://youtu.be/pr1cRGwU7oA"><img src=".github/readme/video.jpg" alt="Watch the ClearEq demo video on YouTube (2 minutes 40 seconds, English captions)" width="560"></a>

**[▶ Watch on YouTube](https://youtu.be/pr1cRGwU7oA)** · 2:40 · English captions. The barrier · before and after · exploring with the arrow keys · solving with read-back, checks and hints · Bahasa Indonesia · an offline worksheet on a phone with the network off · what we tested and what is still pending.

## What it does

| | |
|---|---|
| **Before / After** | A ten-second quiz: listen to a flat reading, guess among look-alikes, then compare with ClearEq's reading. |
| **Explore** | MathML with a moving highlight, a spoken transcript, a keyboard structure tree and on-screen buttons: `↓` in · `↑` out · `→` next · `←` previous. |
| **Workpad** | Reads back every line as typed, checks it against the line before, explains a wrong step, and saves the work as text. |
| **Hints** | *Hint* names one strategy for the line you are on — clear the fraction, open the brackets, collect the x terms, move the number, divide — never the answer. |
| **Two output modes** | *I use a screen reader*: ClearEq stays silent and announces through one live region. *Speak for me*: the device voice reads aloud; `Esc` stops it. |
| **Offline worksheets** | A teacher picks tasks or types their own; ClearEq builds one HTML file (≈ 46 KB) with the same reader, checker and hints. It runs with no internet and no account. |
| **Comfort** | English or Bahasa Indonesia (Indonesian math terms follow MathCAT), verbose or brief speech, light or dark theme (text contrast ≥ 7:1), text up to 150 %. |

## Screenshots

<table>
  <tr>
    <td width="50%" valign="top">
      <img src=".github/readme/reveal.jpg" alt="After a guess: the three look-alike equations, and ClearEq's reading 'start fraction, x squared plus 3 x, over, x minus 1, end fraction, equals 2'." width="360"><br>
      <b>Listen, guess, compare.</b> Read flat, all three choices sound the same; ClearEq says where every part starts and ends.
    </td>
    <td width="50%" valign="top">
      <img src=".github/readme/explore.jpg" alt="Explorer: the numerator 2x − 1 is highlighted, the transcript reads 'left side › numerator: 2 x minus 1', with the structure outline below." width="360"><br>
      <b>Explore with the arrow keys.</b> The highlight, the transcript and the outline follow every move.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <img src=".github/readme/check.jpg" alt="Workpad: the step '2x - 1/3 = x + 2' is read back as '2 x minus, start fraction, 1, over, 3, end fraction', and marked Not equivalent with an explanation." width="360"><br>
      <b>Every line is read back and checked.</b> A missing bracket is heard, caught and explained.
    </td>
    <td valign="top">
      <img src=".github/readme/hint.jpg" alt="Workpad: line 1 '2x − 1 = 3x + 6' marked Equivalent, and a hint: 'Get every x on one side: subtract 3x from both sides.'" width="360"><br>
      <b>A hint, never the answer.</b> One strategy for the line you are on.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <img src=".github/readme/bahasa.jpg" alt="The Practice page in Bahasa Indonesia; the transcript reads 'ruas kiri › pembilang: 2 x kurang 1'." width="360"><br>
      <b>Bahasa Indonesia.</b> Interface, speech and feedback, with the math terms NVDA's MathCAT uses.
    </td>
    <td valign="top">
      <img src=".github/readme/dark.jpg" alt="The Practice page in the dark theme with larger text." width="360"><br>
      <b>Dark theme, larger text.</b> Text contrast of at least 7:1 in both themes.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <img src=".github/readme/offline.jpg" alt="Offline worksheet builder: six practice tasks, a box for the teacher's own equations, and the measured file size 45.8 KB." width="360"><br>
      <b>Build an offline worksheet.</b> Pick tasks or type your own; the file size is measured, not estimated.
    </td>
    <td valign="top">
      <img src=".github/readme/evidence.jpg" alt="Evidence page: 224 unit tests passing, 0 type errors, 0 runtime AI calls, 45.8 KB offline file, and the list of automated checks." width="360"><br>
      <b>Evidence in the app.</b> What is tested, how to check it, and what is still pending.
    </td>
  </tr>
</table>

<p align="center">
  <img src=".github/readme/mobile.jpg" alt="The explorer on a 390-pixel phone screen." width="230">
  &nbsp;&nbsp;
  <img src=".github/readme/offline-phone.jpg" alt="The downloaded worksheet on a phone with the network switched off: line 1 '2x − 1 = 3x + 6' marked Equivalent, 'Same solution as the previous line. Keep going.'" width="230">
  <br>
  <sub>On a phone: the explorer, and the downloaded worksheet opened with the network switched off.</sub>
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
| **224 unit tests** — look-alike equations never sound the same (13 sets, both languages, both verbosities) while they *do* collide when read flat; every quiz item is fair; next-step hints never give the answer; evaluator matched against mathjs; 2,000 random inputs never crash the parser | ✅ automated (`npm run verify`) |
| **22 Playwright checks** — axe-core WCAG 2.2 A/AA on every view (light, dark, 375 px, Indonesian + screen-reader mode), keyboard-only flagship loop, hints, no synthetic voice in screen-reader mode, offline file with zero network requests and its own axe-core scan | ✅ automated (`npm run verify`); also run against the live site |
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
Regenerate the screenshots above: `npm run build && node scripts/readme-shots.mjs`.

```
src/engine/      parser, MathML, speech, navigation, evaluator, step checker, hints (+ unit tests)
src/offline/     self-contained worksheet runtime and file builder
src/views/       Before/After, Practice, Offline, Evidence
src/components/  Explorer, Workpad, MathView
e2e/             Playwright journeys and axe-core scans
evidence/        templates for real-device and human testing
scripts/         README screenshots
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

Built for **AccessED Hacks 2026** (December 2026). All practice content is synthetic; no learner data is collected.

- **Libraries:** React, Vite, TypeScript, Vitest, Playwright, axe-core; mathjs in tests only.
- **Font:** Atkinson Hyperlegible Next (Braille Institute, OFL).
- **AI assistance:** Claude and Antigravity were used for research, code and tests; results are reviewed and verified by the author.
- **Demo video:** AI narration voice (Kokoro TTS, generated locally) and generated music. Its opening "before" reading is a labelled simulation; every screen in it is the live app.

## License

[MIT](LICENSE) © 2026 Bagus Ardin Prayoga.
