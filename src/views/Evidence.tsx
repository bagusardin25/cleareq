// Judge Evidence: every claim with its proof, or marked "pending" until a real test exists.
import { IconCheck, IconInfo } from '../icons'
import runtimeJs from '../offline/dist/runtime.js?raw'
import { buildOfflineHtml, formatKB } from '../offline/build'
import { TASKS } from '../data/content'
import { useSettings } from '../settings'

const AS_OF = '15 Dec 2026'
const UNIT_TESTS = 224
const E2E_CHECKS = 22
// Measured live from the same builder the Offline page uses (default worksheet, all six tasks).
const OFFLINE_BYTES = buildOfflineHtml({ title: 'Algebra practice', lang: 'en', createdOn: '2026-12-15', tasks: TASKS }, runtimeJs).sizeBytes

function Pending({ children }: { children: string }) {
  return (
    <p className="notice">
      <IconInfo />
      <span>
        <strong>Pending real test.</strong> {children}
      </span>
    </p>
  )
}

export function Evidence() {
  const { settings } = useSettings()
  return (
    <div className="stack" lang="en">
      {settings.lang === 'id' && (
        <p className="notice" lang="id">
          <IconInfo />
          <span>Halaman bukti ini ditulis dalam Bahasa Inggris agar dapat langsung diverifikasi oleh juri internasional.</span>
        </p>
      )}
      <div>
        <h1 id="view-title" tabIndex={-1}>
          Judge evidence
        </h1>
        <p className="lede">Each claim ClearEq makes, with how to check it. Anything not yet tested on real devices or with real people is marked pending, not estimated.</p>
      </div>

      <section className="panel" aria-labelledby="ev-auto">
        <h2 id="ev-auto">Automated checks (real, {AS_OF})</h2>
        <div className="kpi">
          <div>
            <strong>{UNIT_TESTS}</strong> unit tests passing
          </div>
          <div>
            <strong>0</strong> type errors
          </div>
          <div>
            <strong>0</strong> runtime AI calls
          </div>
          <div>
            <strong>{formatKB(OFFLINE_BYTES, 'en')}</strong> offline worksheet file
          </div>
        </div>
        <ul className="checklist">
          <li>
            <IconCheck /> Look-alike equations (13 sets) never produce the same spoken words, in English or Bahasa Indonesia, verbose or brief — checked with pauses removed.
          </li>
          <li>
            <IconCheck /> The same look-alikes <em>do</em> collide when read flat: the barrier, reproduced as a test.
          </li>
          <li>
            <IconCheck /> The evaluator matches mathjs (an independent library) on 17 expressions × 4 value sets.
          </li>
          <li>
            <IconCheck /> 2,000 random inputs: the parser never crashes; out-of-scope input gets a message in both languages.
          </li>
          <li>
            <IconCheck /> Step checker: wrong steps get a number to verify; two specific hints (fraction parentheses, minus before parentheses).
          </li>
          <li>
            <IconCheck /> Offline file: one HTML file with the engine and interface inline; text a teacher types cannot break out of it (tested). Opened in Chrome on {AS_OF}: the
            whole flagship loop works and the page made 0 network requests after loading.
          </li>
          <li>
            <IconCheck /> Next-step hints: one strategy for the line you are on (clear the fraction, open brackets, collect x, move the number, divide) — never the answer; tested for linear equations and simplifying.
          </li>
          <li>
            <IconCheck /> Every quiz item is fair: its three choices read exactly the same when structure is lost, and never the same in ClearEq (tested in both languages).
          </li>
          <li>
            <IconCheck /> Automated accessibility &amp; keyboard E2E ({AS_OF}): {E2E_CHECKS} Playwright checks passing — 0 axe-core WCAG 2.2 A/AA violations across all 4 views (light, dark, 375 px mobile, Indonesian + screen-reader mode, and the standalone offline HTML file) plus keyboard-only flagship loop and focus preservation. Automated checks catch only part of real assistive-tech issues; NVDA/TalkBack and human tests remain tracked below.
          </li>
        </ul>
        <p className="note">
          Run it yourself: <code>npm install &amp;&amp; npm run verify</code> (offline build, type-check, {UNIT_TESTS} unit tests, production build, and {E2E_CHECKS} Playwright + axe-core checks). Source code:{' '}
          <a href="https://github.com/bagusardin25/cleareq">github.com/bagusardin25/cleareq</a>.
        </p>
      </section>

      <section className="panel" aria-labelledby="ev-before">
        <h2 id="ev-before">Before: what a screen reader really says</h2>
        <Pending>The landing page uses a labelled simulation. We will record NVDA reading a worksheet made in Word and saved as PDF, with NVDA version and date, and replace the simulation with that exact transcript.</Pending>
      </section>

      <section className="panel" aria-labelledby="ev-at">
        <h2 id="ev-at">Screen reader matrix</h2>
        <Pending>NVDA + Chrome on Windows and TalkBack + Chrome on Android, feature by feature, including what fails. TalkBack support for MathML is being tested, not assumed.</Pending>
      </section>

      <section className="panel" aria-labelledby="ev-people">
        <h2 id="ev-people">Tests with people</h2>
        <Pending>We are recruiting blind and low-vision testers and a special-education math teacher. Sessions are anonymous, consented and use synthetic tasks. Sighted "eyes-off" checks, if used, are labelled as such and are not a substitute for blind users.</Pending>
      </section>

      <section className="panel" aria-labelledby="ev-prior">
        <h2 id="ev-prior">Prior art we build on</h2>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Prior art comparison table">
          <table>
            <thead>
              <tr>
                <th scope="col">Tool</th>
                <th scope="col">What it does well</th>
                <th scope="col">What ClearEq adds for this barrier</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <a href="https://daisy.github.io/MathCAT">MathCAT</a> (DAISY; built into NVDA 2026.1)
                </td>
                <td>Excellent math speech and navigation, including Indonesian — for MathML.</td>
                <td>Turns typed worksheet math into MathML, works in a browser and on phones, and adds writing with checks. Our Indonesian terms follow MathCAT's.</td>
              </tr>
              <tr>
                <td>MathJax accessibility explorer / Speech Rule Engine</td>
                <td>Verbose/brief speech and synchronized highlight on web pages.</td>
                <td>A practice workpad: read-back of what you type and step checks.</td>
              </tr>
              <tr>
                <td>
                  <a href="https://mathsharedev.benetech.org/about">Mathshare</a> (Benetech; continued by Chakshumathi)
                </td>
                <td>Step-by-step work with a note per step; no account required.</td>
                <td>Automatic, explainable checks with a counterexample; Indonesian speech.</td>
              </tr>
              <tr>
                <td>EquatIO (Texthelp)</td>
                <td>Multimodal math input (voice, handwriting, typing).</td>
                <td>Free and open; keyboard-first; no image OCR on purpose.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" aria-labelledby="ev-limits">
        <h2 id="ev-limits">Limits</h2>
        <ul>
          <li>Algebra only: + − × ÷, fractions, powers, square roots, parentheses, = &lt; &gt; ≤ ≥.</li>
          <li>The checker covers simplifying expressions and linear equations in one variable.</li>
          <li>Mixed numbers typed as "2 1/2" are read left to right as (2·1)/2 — the read-back makes this audible.</li>
          <li>No photo or PDF import; equations are typed or pasted as text.</li>
          <li>Speech uses the voices installed on the device; if there is no Indonesian voice, the transcript still shows the Indonesian text.</li>
        </ul>
      </section>

      <section className="panel" aria-labelledby="ev-credits">
        <h2 id="ev-credits">Credits &amp; AI disclosure</h2>
        <p>
          Built during AccessED Hacks (December 2026). Libraries: React, Vite, TypeScript, Vitest; mathjs in tests only; Atkinson Hyperlegible Next font
          (Braille Institute, OFL). AI assistance (Claude and Antigravity) was used for research, code and tests; results are verified by the author. All practice content is synthetic.
        </p>
      </section>
    </div>
  )
}
