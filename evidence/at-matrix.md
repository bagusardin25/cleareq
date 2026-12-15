# Assistive technology matrix (M0 spike → final)

Status: **Pending real test.** Fill in from real devices only. Partial and fail results stay in the table; they are evidence too.

Legend: ✅ works · ⚠️ partial (describe) · ❌ fails (describe) · — not tested

## Setup

| Item | Value |
|---|---|
| Tested by / date | |
| Windows + NVDA version | |
| Desktop browser + version | |
| Android version + device | |
| TalkBack version | |
| Mobile browser + version | |

## Results — spike.html

| # | Check | NVDA + Chrome (Win) | TalkBack + Chrome (Android) | Notes |
|---|---|---|---|---|
| A1 | Native MathML is read as math (not "graphic" or silence) | | | |
| A2 | Native MathML can be explored part by part | | | |
| B1 | Tab reaches the tree; NVDA switches to focus mode by itself | | n/a (no arrow keys) | |
| B2 | ↓ ↑ → ← move as expected and the new part is announced once | | | |
| B3 | Breadcrumb ("left side > numerator") is announced | | | |
| B4 | O (overview) and V (verbosity) reach the page, not NVDA quick-nav | | n/a | |
| C1 | On-screen buttons can be found and activated | | | |
| C2 | After a button, the live region announces the new part exactly once | | | |
| C3 | No double speech in "I use a screen reader" mode | | | |
| C4 | "Speak for me" mode speaks in English (en-US voice present) | | | |
| C5 | "Speak for me" mode speaks in Bahasa Indonesia (id-ID voice present) | | | |
| D1 | Indonesian terms sound right to a native speaker (pecahan/per/akhir pecahan, kuadrat, pangkat …) | | | |

## Decision for the real UI (fill after testing)

- Desktop navigation: …
- Mobile navigation: …
- What we will NOT claim: …
