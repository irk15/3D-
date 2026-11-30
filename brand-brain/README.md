# Brand Brain

A living brand system: the brand is a file (`brand.json`), and three tools read it.

- **Brand** (`index.html`): shows the rulebook and lets you load another client's `brand.json`.
- **Studio**: locked canvas templates (post, story, banner). Colours, fonts, margins and logo come only from `brand.json`. Copy that breaks the voice rules cannot be exported.
- **Checker**: drop in any image and get a score, colour problems with nearest brand colour, a map of off-brand pixels, format and resolution checks, and a copy check. Runs in the browser; nothing is uploaded.
- **Brand World** (`world.html`): Three.js walkthrough. Rooms for logo, colours, a gallery of generated pieces, and the rulebook. Type a brief at the bottom and a new piece is written, laid out and hung in the gallery as **pending**; click it to approve.

## Optional AI

Everything works without a key. With a Claude API key (top right, kept in session storage only, sent only to api.anthropic.com) you also get AI-written copy inside the voice rules, and an AI design review in the Checker for logo, typography and layout. The AI calls are not covered by the offline tests.

## Onboarding a real brand

Edit `brand.json` (or load one on the Brand tab). The demo brand, Hearth & Co., is fictional. The logo is a code-drawn wordmark; a real logo file would replace `drawLogo` in `studio.js`.

## Limits

The automatic checker judges colour, format, resolution and copy. It cannot judge logo placement, typography or layout; that is what the AI review is for. Treat scores as guidance with a human override.

## Files

`brand.json` rules &middot; `brand.js` shared helpers &middot; `studio.js` templates &middot; `checker.js` scoring &middot; `app.js` Brand tab and tabs &middot; `world.html` + `world.js` 3D world &middot; `style.css`
