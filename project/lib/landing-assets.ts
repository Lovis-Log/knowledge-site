// Only these deliberately exported screenshots and illustrations are public.
export const landingAssets = {
  bookMath: "/images/landing/cover-book-math-v2.webp",
  bookNews: "/images/landing/cover-book-news-v2.webp",
  bookCpp: "/images/landing/cover-campus-cpp.webp",
  book: "/images/landing/open-book-v2.webp",
} as const;

export const variants = ["en-light", "en-dark", "zh-light", "zh-dark"] as const;
const screenshots = ["campus", "phone", "excerpt", "shelf", "read", "mark", "panel"] as const;
export type Screenshot = (typeof screenshots)[number];
export function hasMobile(name: Screenshot) {
  return name === "shelf" || name === "read" || name === "mark" || name === "panel";
}
export function screenshotUrl(name: Screenshot, variant: (typeof variants)[number], mobile = false) {
  return `/images/landing/${name}${mobile ? "-sm" : ""}-${variant}.webp`;
}

export const publicLandingAssets: readonly string[] = [
  ...Object.values(landingAssets),
  ...screenshots.flatMap(name => variants.flatMap(variant =>
    hasMobile(name) ? [screenshotUrl(name, variant), screenshotUrl(name, variant, true)] : [screenshotUrl(name, variant)])),
];
