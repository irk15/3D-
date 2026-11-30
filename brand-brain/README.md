# Brand Brain

A living brand system: the brand is a file (`brand.json`), and three tools read it.

- **Brand** (`index.html`): shows the rulebook and lets you load another client's `brand.json`.
- **Studio**: locked canvas templates (post, story, banner). Colours, fonts, margins and logo come only from `brand.json`. Copy that breaks the voice rules cannot be exported.
- **Checker**: drop in any image and get a score, colour problems with nearest brand colour, a map of off-brand pixels, format and resolution checks, and a copy check. Runs in the browser; nothing is uploaded.
- **Brand World** (`world.html`): Three.js walkthrough. Rooms for logo, colours, a gallery of generated pieces, and the rulebook. Type a brief at the bottom and a new piece is written, laid out and hung in the gallery as **pending**; click it to approve.

## Optional AI

Everything works without a key. With a Claude API key (top right, kept in session storage only, sent only to api.anthropic.com) you also get AI-written copy inside the voice rules, and an AI design review in the Checker for logo, typography and layout. The AI calls are not covered by the offline tests.

## Brands

`brand.json` is the default and is **Leon's, provisional**: only the yellow (#FBD90C, from leons.ca), the tagline and the warm, family-run tone come from public sources. The other colours, the font (Inter), the voice limits and the text wordmark are placeholders until the real brand guide values are filled in.

`brand-hearth.json` is a fictional demo brand; open any page with `?brand=hearth` to use it.

To finish Leon's: fix the hex values, fonts and voice rules in `brand.json`, drop the real logo file(s) in this folder and set `logo.image` (and `logo.imageOnDark` for dark backgrounds). Templates, checker and the 3D world pick them up automatically. You can also load any brand file on the Brand tab.

## Limits

The automatic checker judges colour, format, resolution and copy. It cannot judge logo placement, typography or layout; that is what the AI review is for. Treat scores as guidance with a human override.

## Files

`brand.json` rules &middot; `brand.js` shared helpers &middot; `studio.js` templates &middot; `checker.js` scoring &middot; `app.js` Brand tab and tabs &middot; `world.html` + `world.js` 3D world &middot; `style.css`
