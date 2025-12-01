# Acceptance Test Plan

## Scope
Covers key acceptance criteria for T6 (media), T11 (compatibility), T13 (diagnostics), T14 (accessibility), T15 (account deletion).

## T6 – Image Upload
- Reject files >10MB.
- Reject dimensions >2048x2048.
- Accept JPEG/PNG/WebP; reject others.
- Show progress; allow retry and cancel (UI events verified).
- Verify stored in user path; owner-only write; controlled read.

## T11 – Compatibility Scoring
- Deterministic pure function with no side effects.
- Load baseline matrix from `compatibility-matrix.md` mapping.
- Fixtures:
  - Aries × Leo = 3; Taurus × Virgo = 3; Gemini × Libra = 3; Cancer × Scorpio = 3.
  - Aries × Cancer = 0; Capricorn × Aries = 0.
- Input validation: unknown sign → safe default (neutral=1) or explicit error per implementation.

## T13 – Diagnostics
- Auth: session reported as valid when logged in; invalid otherwise.
- DB: select from an RLS-protected table returns owned rows; forbidden otherwise.
- Storage: signed URL generation/list for owned image succeeds; non-owned denied.
- Error display surfaced in UI and logs in dev.

## T14 – Accessibility
- All tappable elements have `accessibilityLabel`.
- Touchable hit area meets minimum (e.g., hitSlop or size >=44x44 points).
- Text contrast meets WCAG AA for foreground/background pairs used.

## T15 – Account Deletion
- Confirmation flow required.
- Profile row removed from DB.
- Owned media paths deleted; no dangling files.
- Session revoked/sign out completed; app returns to signed-out state.
