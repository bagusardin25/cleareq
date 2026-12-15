# ClearEq

**Hear the structure of an algebra equation, move through it part by part, and solve it step by step — every line you type is read back and checked. Works with your own screen reader or speaks for itself, in English or Bahasa Indonesia.**

[![CI](https://github.com/bagusardin25/cleareq/actions/workflows/ci.yml/badge.svg)](https://github.com/bagusardin25/cleareq/actions/workflows/ci.yml)

[Live demo](https://cleareq.vercel.app) · [Video](<TBD — P11>) · [Devpost](<TBD — P11>) · [Prior art](#prior-art-credited-not-beaten)

> Status (15 Dec 2026): engine, interface and offline worksheet file built; 197 unit tests. Numbers marked *pending* are filled only from real tests.

## The barrier

> *A blind or low-vision Grade 10 student wants to do tonight's algebra worksheet, but the equations arrive as a PDF, a Word file or an image. Her screen reader reads them as "graphic" or as flat text with no boundaries, so she cannot tell an exponent from a coefficient — and when she types an answer, nothing tells her that one missing parenthesis changed its meaning.*

- **Before:** the exact words a screen reader says for our synthetic worksheet PDF, recorded with NVDA (version and date shown in the app). *Pending real recording.*
- **After:** ClearEq speaks the same equation with explicit boundaries — *"start fraction, x squared plus 3 x, over, x minus 1, end fraction, equals 2"* — and lets her move into the numerator, the denominator or one term with the arrow keys or on-screen buttons.
- **Writing:** she types `x+3/x-1` and hears *"x plus, start fraction, 3, over, x, end fraction, minus 1"* plus *"At x = 2 the previous line equals 5, but this line equals 2.5. Did you mean (x+3)/(x-1)?"*

## Verify in 2 minutes (no login)

1. Open the live demo → the **Before / After** quiz: hear the flat reading, guess the equation, then hear ClearEq's version.
2. Choose **I use a screen reader** (your NVDA/TalkBack speaks) or **Speak for me** (ClearEq speaks, transcript on screen).
3. In **Practice**, explore with ↓ in · ↑ out · → next · ← previous · Home · O overview · V verbosity, or the on-screen buttons.
4. In the **Workpad**, type `x+3/x-1` against `(x+3)/(x-1)` and listen to the echo and the counterexample.
5. **Offline**: pick tasks (or type your own), then download one HTML file (≈ 38 KB for the default worksheet, measured in the app) that runs with no internet and makes no network requests.
6. **Judge Evidence** lists the screen-reader matrix, human test log and known limits.
7. Locally: `npm install && npx playwright install chromium && npm run verify` — offline build, type-check, 197 unit tests, production build, and 21 Playwright checks (axe-core WCAG 2.2 A/AA on every view, light/dark/375 px, keyboard-only flagship loop, offline file with no network).

## How it works

One rule-based engine (`src/engine/`, no AI at runtime): a parser for AsciiMath-style input and a LaTeX subset builds one tree, which produces MathML for the learner's own screen reader (e.g. NVDA + MathCAT), English or Indonesian speech (Indonesian terms follow MathCAT's Indonesian rules), structural navigation, and a numeric evaluator for step checks. Simplify steps are compared at ≥ 5 test values; linear-equation steps by their solutions. `mathjs` is used only in tests, as an independent oracle.

## Prior art (credited, not "beaten")

- **MathCAT** (DAISY; built into NVDA 2026.1): navigation conventions and Indonesian vocabulary. MathCAT reads MathML; ClearEq turns worksheet math into MathML and adds writing and checking.
- **MathJax accessibility explorer / Speech Rule Engine:** verbose/brief speech and synchronized highlight.
- **Mathshare** (Benetech, now continued by Chakshumathi): step-by-step workpad with notes.
- **EquatIO** (Texthelp): multimodal math input; commercial.

## Real vs synthetic

| Part | Status |
|---|---|
| Parser, MathML, speech (EN/ID), navigator, evaluator, step checker | Real, rule-based, unit-tested |
| Before transcripts | Real screen-reader recordings of a synthetic worksheet — *pending* |
| Practice problems & benchmark | Synthetic, written by the team (OpenStax items, if used, credited CC BY 4.0) |
| Screen-reader matrix & human tests | Real — *pending*; failures are listed too |

## Limits

- Algebra only: + − × ÷, fractions, powers, square roots, parentheses, = < > ≤ ≥. Out-of-scope input gets an honest message, never a crash.
- The step checker covers two task types: simplifying expressions and solving linear equations in one variable.
- No photo/OCR input (a silent misread exponent is unsafe for blind learners).
- TalkBack support for MathML is being tested, not assumed.

## Credits

Built during AccessED Hacks (December 2026). Libraries: React, Vite, TypeScript, Vitest, mathjs (tests only). AI assistance (Claude) was used for research, code and tests; results are verified by the author.
