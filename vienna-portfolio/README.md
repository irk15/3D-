# two26.studio local clone

Direct-reuse clone of https://two26.studio/ (homepage), captured 2026-12-06.

Run:  node serve.js . 8226   ->  http://localhost:8226/
(Use HTTP. Video range requests and fonts need the server, so don't open the page via file://.)

- index.html: the original server HTML, unmodified DOM. All 20+ inline GSAP scripts are kept as-is.
- assets/<host>/...: original Webflow CSS/JS, jQuery, GSAP 3.15 + SplitText/ScrollTrigger/DrawSVG/MotionPath/CustomEase/CustomBounce,
  Lenis 1.1.20, fonts (MD Nichrome, Neue Montreal), all images, responsive srcset variants, hover images, 3 MP4s + posters.
- clone-fixes.css/js: empty hooks. No fixes were needed.
- Only change to the source: URLs rewritten to local paths and SRI integrity attributes removed.
- ASSETS.json: per-file download manifest. VERIFY.json: Playwright results. _verify/: screenshots.

Not cloned (external by design): links to /work, /about and /work/* subpages (homepage-only scope),
Awwwards/Instagram/LinkedIn links, mailto: links.
