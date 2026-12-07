const denseFormulaCount = 100;
const readingFont = /^KaTeX_(Main-Regular|Math-Italic|AMS-Regular|Size[1-4]-Regular)\.[\w.-]+\.woff2$/;

export function preloadChapterFonts(html: string, mediaFiles: readonly string[]) {
  if ((html.match(/class="katex"/g)?.length ?? 0) < denseFormulaCount) return html;

  // KaTeX otherwise discovers these fonts during layout of a large article.
  const hints = mediaFiles.filter((file) => {
    const face = readingFont.exec(file)?.[1];
    if (!face || html.includes(`href="/_next/static/media/${file}"`)) return false;
    if (face === "AMS-Regular") return /\bamsrm\b/.test(html);
    if (face.startsWith("Size")) return new RegExp(`\\bsize${face[4]}\\b`).test(html);
    return true;
  }).map((file) => `<link rel="preload" href="/_next/static/media/${file}" as="font" type="font/woff2" crossorigin="anonymous">`).join("");

  return html.replace("</head>", `${hints}</head>`);
}
