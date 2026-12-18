# Landing heading font

Noto Serif SC, weight 500, distributed under the included SIL Open Font License.

Source: https://github.com/google/fonts/tree/main/ofl/notoserifsc

Regenerate the WOFF2 when Chinese landing or account copy changes. Use the Google Fonts CSS API `text` parameter with the sorted unique non-ASCII characters from landing-copy.ts, landing-page.tsx, landing-story.tsx and auth-flow.tsx, excluding whitespace, BOM and icon glyphs. Request `Noto Serif SC:wght@500` and `display=swap`, then download the font URL returned in the CSS. If returned as TTF, convert with fontTools TTFont flavor=woff2. Check the font cmap against the source characters and keep this license with the font.

The local Next.js font loader serves this subset through /_next/static/, including to anonymous readers, without runtime requests to Google Fonts.
