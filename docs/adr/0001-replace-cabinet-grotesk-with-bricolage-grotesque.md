# 1. Replace Cabinet Grotesk with Bricolage Grotesque

- Status: Accepted
- Date: 2026-12-27

## Context

The app used Cabinet Grotesk (Indian Type Foundry, distributed by Fontshare). Its eight OTF files were committed to `assets/fonts` in `ac8d4e8` (2026-04-27).

The current license of Cabinet Grotesk, the ITF Free Font License (FFL) 2.0 dated 2026-08-17, allows embedding the font in a mobile app. It does not allow distributing the font files through a publicly accessible repository, and it does not allow modifying, subsetting or converting them. This repository is public and MIT licensed, so the font files did not fit it.

Cabinet Grotesk also has no tabular figures (no `tnum` feature), so the numbers in the forecast list changed width from row to row.

## Decision

Use Bricolage Grotesque, licensed under the SIL Open Font License 1.1 with no Reserved Font Name. The license text is in [`assets/fonts/OFL.txt`](../../assets/fonts/OFL.txt).

React Native does not apply variable font axes reliably on Android, so the app ships four static instances. [`scripts/fonts/build-bricolage.sh`](../../scripts/fonts/build-bricolage.sh) builds them from the official variable font. The script pins the source file (`google/fonts` commit `f2b2c93`) and fonttools 4.57.0 by SHA-256, and it builds byte-identical files on every run:

| Instance | Weight | Optical size | Use |
|---|---|---|---|
| Regular | 400 | 14 pt | Body, captions, labels |
| Medium | 500 | 14 pt | Navigation labels, buttons |
| Bold | 700 | 14 pt | Titles, city names, highlighted numbers |
| Display | 800 (ExtraBold) | 96 pt | The hero temperature only |

Bricolage Grotesque has no Black weight, so ExtraBold takes the hero. The width axis stays at 100. The OFL allows these modified versions.

Numbers use tabular figures through the `numeric` prop of `UIText`.

The Cabinet Grotesk files are removed from the tree. The git history is not rewritten, because a rewrite would change every published commit SHA that pull requests and notes refer to. The files remain in past commits and are no longer distributed from the current tree.

## Consequences

- The app looks different. Bricolage Grotesque has a larger x-height (0.528 em against 0.480 em), so text reads larger at the same point size.
- Four weights instead of eight: the thin and light weights no longer appear in small text.
- The fonts weigh 363 KB (4 files of about 90 KB) against 303 KB before (8 files of about 38 KB).
- Rebuilding the fonts needs only `python3` and `curl`. Nobody needs to run the script to clone and run the app.

## Alternatives considered

- **Keep Cabinet Grotesk and download it from Fontshare at install time.** It keeps the look, but the download endpoint is not a documented stable API, and an open license in the repository was preferred.
- **System fonts (SF Pro, Roboto).** Tabular figures and no files to ship, but the app loses its typographic identity and looks different on each platform.
