# Benchmark equations (synthetic, written by the team)

Ten Grade 7–10 algebra items. Each one has look-alikes that sound the same when structure is lost. Type them into Word with the Equation Editor for the "Before" recording (see ../README.md). The same items feed the landing quiz and the unit tests in `src/engine/speech.test.ts`.

| # | Equation (AsciiMath) | Looks like (when read flat) |
|---|---|---|
| 1 | `(x^2+3x)/(x-1) = 2` | `x^2+3x/x-1 = 2` · `x^2+(3x)/(x-1) = 2` |
| 2 | `x^(n+1) + 1` | `x^n + 1 + 1` · `x^(n+1+1)` |
| 3 | `sqrt(x+1) - 3` | `sqrt(x) + 1 - 3` · `sqrt(x+1-3)` |
| 4 | `(2x-1)/3 = x+2` | `2x - 1/3 = x+2` · `2x - 13 = x+2` |
| 5 | `-x^2 + 5x - 6` | `(-x)^2 + 5x - 6` |
| 6 | `2(x+3) - 4 = 10` | `2x + 3 - 4 = 10` |
| 7 | `a/(b/c)` | `a/b/c` |
| 8 | `(x+1)^2 = x^2 + 2x + 1` | `x + 1^2 = x^2 + 2x + 1` |
| 9 | `1/(2x) + 1/2` | `1/2x + 1/2` |
| 10 | `3x/(x+1) <= 2` | `3x/x + 1 <= 2` |

## Landing quiz: "Which equation did you hear?"

Six items. The **Before** audio is the real NVDA transcript of the PDF (once recorded). Choices appear in random order.

| Quiz | Correct | Distractor 1 | Distractor 2 |
|---|---|---|---|
| Q1 | `(x^2+3x)/(x-1) = 2` | `x^2+3x/x-1 = 2` | `x^2+(3x)/(x-1) = 2` |
| Q2 | `x^(n+1) + 1` | `x^n + 1 + 1` | `x^(n+1+1)` |
| Q3 | `sqrt(x+1) - 3` | `sqrt(x) + 1 - 3` | `sqrt(x+1-3)` |
| Q4 | `(2x-1)/3 = x+2` | `2x - 1/3 = x+2` | `2x - 13 = x+2` |
| Q5 | `1/(2x) + 1/2` | `1/2x + 1/2` | `1/(2x + 1/2)` |
| Q6 | `3x/(x+1) <= 2` | `3x/x + 1 <= 2` | `3(x/(x+1)) <= 2` |

Note: Q6's distractor 2 has the same value as the correct answer but a different written form; keep it only if testers find it fair.
