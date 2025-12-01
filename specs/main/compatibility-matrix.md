# Sign Compatibility Matrix (Baseline)

Scale: 0 (poor), 1 (neutral), 2 (good), 3 (excellent).

Columns/rows are Sun signs for the initial baseline. Future: incorporate Moon/Rising with weights.

|       | Ari | Tau | Gem | Can | Leo | Vir | Lib | Sco | Sag | Cap | Aqu | Pis |
|-------|-----|-----|-----|-----|-----|-----|-----|-----|-----|-----|-----|-----|
| Ari   | 1   | 1   | 2   | 0   | 3   | 1   | 2   | 0   | 3   | 0   | 2   | 1   |
| Tau   | 1   | 1   | 1   | 2   | 1   | 3   | 1   | 2   | 1   | 3   | 1   | 2   |
| Gem   | 2   | 1   | 1   | 1   | 2   | 1   | 3   | 0   | 2   | 0   | 3   | 1   |
| Can   | 0   | 2   | 1   | 1   | 2   | 2   | 1   | 3   | 1   | 2   | 0   | 3   |
| Leo   | 3   | 1   | 2   | 2   | 1   | 0   | 2   | 0   | 3   | 0   | 2   | 1   |
| Vir   | 1   | 3   | 1   | 2   | 0   | 1   | 1   | 2   | 1   | 3   | 1   | 2   |
| Lib   | 2   | 1   | 3   | 1   | 2   | 1   | 1   | 0   | 2   | 0   | 3   | 1   |
| Sco   | 0   | 2   | 0   | 3   | 0   | 2   | 0   | 1   | 1   | 2   | 0   | 3   |
| Sag   | 3   | 1   | 2   | 1   | 3   | 1   | 2   | 1   | 1   | 0   | 2   | 1   |
| Cap   | 0   | 3   | 0   | 2   | 0   | 3   | 0   | 2   | 0   | 1   | 1   | 2   |
| Aqu   | 2   | 1   | 3   | 0   | 2   | 1   | 3   | 0   | 2   | 1   | 1   | 1   |
| Pis   | 1   | 2   | 1   | 3   | 1   | 2   | 1   | 3   | 1   | 2   | 1   | 1   |

Weights (initial):
- Sun: 1.0
- Moon: 0.6 (future)
- Rising: 0.4 (future)

Scoring function (initial):
- score = matrix[sunA][sunB]
- Future: weighted sum of (sun, moon, rising) with normalization to 0–100.

Acceptance tests (fixtures):
- Aries × Leo → 3
- Taurus × Virgo → 3
- Gemini × Libra → 3
- Cancer × Scorpio → 3
- Aries × Cancer → 0
- Capricorn × Aries → 0
