"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import localFont from "next/font/local";
import { AccountIcon } from "@/components/account-icon";
import { ElasticGrid } from "@/components/elastic-grid";
import { ThemeToggle } from "@/components/theme-toggle";
import { UiLanguageToggle } from "@/components/ui-language-toggle";
import { UiText } from "@/components/ui-text";
import { api } from "@/lib/api";
import { uiLabel } from "@/lib/ui-language";
import type { AuthView } from "./auth-modal";
import { LandingAuth } from "./auth-entry";
import { LandingLibraryLink } from "./library-entry";
import { landingCopy as copy, landingFeatures, landingQuestions, landingVolumes } from "./landing-copy";
import { landingAssets, landingImage } from "@/lib/landing-assets";
import { LandingPicture, warmLandingVariants } from "./landing-picture";
import { LandingStory } from "./landing-story";
import styles from "./landing-redesign.module.css";

const headingSerif = localFont({
  src: "./fonts/noto-serif-sc-landing-500.woff2",
  weight: "500",
  style: "normal",
  display: "swap",
  variable: "--font-landing-serif",
  adjustFontFallback: false,
  fallback: ["Source Han Serif SC", "Noto Serif CJK SC", "Songti SC", "STSong", "SimSun", "Georgia", "serif"],
});

function Arrow() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14" /></svg>;
}

function FeatureIcon({ index }: { index: number }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={[
      "M4 16 16 4a2.83 2.83 0 0 1 4 4L8 20l-5 1 1-5Zm10-10 4 4M4 16l4 4",
      "M5 5v5H1m4-1a8 8 0 1 1 0 7M12 8v5l3 2",
      "M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm6 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
    ][index]} />
  </svg>;
}

export function LandingPage() {
  const [auth, setAuth] = useState<{ view: AuthView; trigger: HTMLElement; next?: string } | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const closeAuth = useCallback(() => setAuth(null), []);
  const authProps = auth ? { view: auth.view, next: auth.next, returnFocusTo: auth.trigger, onClose: closeAuth } : null;
  const root = useRef<HTMLDivElement>(null);
  const openLibraryLogin = (href: string, trigger: HTMLAnchorElement) => setAuth({ view: "login", trigger, next: href });

  useEffect(() => {
    setHydrated(true);
    let live = true;
    const refresh = () => {
      api<{ user: unknown | null }>("/api/auth/me")
        .then(({ user }) => { if (live) setSignedIn(Boolean(user)); })
        .catch(() => { /* Public content remains available without the API. */ });
    };
    refresh();
    const resume = (event: PageTransitionEvent) => { if (event.persisted) refresh(); };
    window.addEventListener("pageshow", resume);
    // Warm alternate theme/language screenshots after first paint so toggling swaps in one frame.
    const scheduleWarm = () => warmLandingVariants();
    const idleId = typeof window.requestIdleCallback === "function"
      ? window.requestIdleCallback(scheduleWarm, { timeout: 1200 })
      : window.setTimeout(scheduleWarm, 350);
    return () => {
      live = false;
      window.removeEventListener("pageshow", resume);
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
      else window.clearTimeout(idleId);
    };
  }, []);

  useEffect(() => {
    const items = [...(root.current?.querySelectorAll<HTMLElement>("[data-landing-reveal]") ?? [])];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let observer: IntersectionObserver | undefined;
    function disconnect() {
      observer?.disconnect();
      observer = undefined;
    }
    function setup() {
      disconnect();
      if (reduced.matches || !("IntersectionObserver" in window)) {
        items.forEach((item) => { item.dataset.landingReveal = "visible"; });
        return;
      }
      const current = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const item = entry.target as HTMLElement;
          current.unobserve(item);
          item.dataset.landingReveal = "visible";
        });
      }, { threshold: .1, rootMargin: "40px 0px" });
      // The collection covers replay their wipe on every entry, including
      // back/forward and restored scroll positions. Everything else keeps the
      // natural scroll-triggered reveal and is only closed below the fold.
      // Measure first, then write, so one style pass resolves every closed clip.
      const wiping = new Set(items.filter((item) =>
        item.hasAttribute("data-landing-volume") || item.getBoundingClientRect().top > innerHeight * .95,
      ));
      items.forEach((item) => { item.dataset.landingReveal = wiping.has(item) ? "pending" : "visible"; });
      if (wiping.size) void root.current?.offsetHeight;
      observer = current;
      items.forEach((item) => current.observe(item));
    }
    // A page restored from the back/forward cache keeps its finished DOM, so
    // reset it and let the observer wipe the covers again. Closing the covers
    // before the page is frozen keeps the restored frame from flashing open.
    const suspend = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      disconnect();
      items.forEach((item) => { if (item.hasAttribute("data-landing-volume")) item.dataset.landingReveal = "pending"; });
    };
    const resume = (event: PageTransitionEvent) => { if (event.persisted) setup(); };
    setup();
    reduced.addEventListener("change", setup);
    window.addEventListener("pagehide", suspend);
    window.addEventListener("pageshow", resume);
    return () => {
      disconnect();
      reduced.removeEventListener("change", setup);
      window.removeEventListener("pagehide", suspend);
      window.removeEventListener("pageshow", resume);
    };
  }, []);


  function entrance(className: string) {
    return <LandingLibraryLink className={className} signedIn={signedIn} onOpen={openLibraryLogin}><UiText {...copy.enter} /><Arrow /></LandingLibraryLink>;
  }

  return (
    <div ref={root} id="lovismind-landing" className={`${headingSerif.variable} ${styles.landing}`} data-motion="on" data-intro={hydrated ? "ready" : undefined}>
      <header className={styles.header}>
        <div className={`${styles.shell} ${styles.headerInner}`}>
          <a href="#top" className={styles.brand} {...uiLabel("LovisMind 首页", "LovisMind home")}>
            <img src="/brand/lovismind-mark-144.webp" width={36} height={36} alt="" /><span>LovisMind</span><span className={styles.brandDescription}><UiText zh="个人知识库" en="Lovis’s personal knowledge vault" /></span>
          </a>
          <nav className={styles.sectionNav} {...uiLabel("页面导航", "Page navigation")}>
            <a href="#vault-preview"><UiText zh="阅读方式" en="How to read" /></a>
            <a href="#collections"><UiText zh="书库" en="Library" /></a>
            <a href="#reflection"><UiText zh="关于本站" en="About this site" /></a>
          </nav>
          <div className={styles.headerActions}>
            <div className={styles.headerToggles} onPointerEnter={() => warmLandingVariants(true)} onFocus={() => warmLandingVariants(true)}>{hydrated && <><ThemeToggle /><UiLanguageToggle /></>}</div>
            <LandingLibraryLink id="landing-account-entry" className={styles.account} signedIn={signedIn} onOpen={openLibraryLogin}>
              <AccountIcon /><UiText zh={signedIn ? "书库" : "登录"} en={signedIn ? "Library" : "Sign in"} />
            </LandingLibraryLink>
          </div>
        </div>
      </header>

      <section id="top" className={`${styles.hero} ${styles.shell}`} aria-labelledby="landing-title">
        <div className={styles.heroCopy}>
          <h1 id="landing-title"><span className={styles.heroLine} data-landing-entry><UiText {...copy.heroTitle} /></span><span className={`${styles.heroLine} ${styles.heroAccent}`} data-landing-entry style={{ animationDelay: "90ms" }}><UiText {...copy.heroAccent} /></span></h1>
          <p className={styles.heroDescription} data-landing-entry style={{ animationDelay: "160ms" }}><UiText {...copy.heroDescription} /></p>
          <div className={styles.actions} data-landing-entry style={{ animationDelay: "220ms" }}>
            {entrance(styles.primary)}
            <LandingLibraryLink href="/register/" className={styles.registerLink} onOpen={(_, trigger) => {
              setAuth({ view: "register", trigger, next: "/library/" });
            }}><UiText {...copy.createAccount} /></LandingLibraryLink>
          </div>
          <noscript><p><a href="/login/"><UiText zh="登录" en="Sign in" /></a></p></noscript>
        </div>
        <div className={styles.heroArt} aria-hidden="true">
          <div className={styles.heroStageNote}><UiText zh="学习、阅读与思考的记录。" en="Notes on learning, reading and reflection." /></div>
          <div className={styles.heroDesktopLayer} data-landing-entry style={{ animationDelay: "150ms" }}><LandingPicture name="campus" width={1216} height={385} priority /></div>
          <div className={styles.heroMobileLayer} data-landing-entry style={{ animationDelay: "210ms" }}><LandingPicture name="phone" width={420} height={900} eager /></div>
          <div className={styles.heroResumeLayer} data-landing-entry style={{ animationDelay: "270ms" }}><LandingPicture name="excerpt" width={410} height={138} eager /></div>
        </div>
      </section>

      <LandingStory paused={false} />

      <section id="reading-features" className={`${styles.features} ${styles.shell}`} aria-labelledby="features-title">
        <div className={`${styles.featureCopy} ${styles.reveal}`} data-landing-reveal="visible">
          <h2 id="features-title"><UiText zh="专注阅读，" en="Read closely." /><br /><span><UiText zh="随手记录。" en="Take notes." /></span></h2>
          <p><UiText zh="简洁的版面，顺手的阅读工具，留出更多空间给正文与思考。" en="A clean layout and simple tools leave room for the text and your thoughts." /></p>
          <a href="#collections" className={styles.featureLink}><UiText zh="浏览藏书" en="View the shelves" /><Arrow /></a>
        </div>
        <div className={styles.featureWorkbench}>
          <div className={styles.featureWorkbenchHead}><UiText zh="阅读功能" en="Reading features" /></div>
          <ul>{landingFeatures.map((item, index) => <li key={item.title.en} className={styles.reveal} data-landing-reveal="visible" style={{ transitionDelay: `${index * 75}ms` }}><span className={styles.featureSymbol} aria-hidden="true"><FeatureIcon index={index} /></span><div><h3><UiText {...item.title} /></h3><p><UiText {...item.description} /></p></div><span className={styles.featureNumber} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span></li>)}</ul>
        </div>
      </section>

      <section id="collections" className={styles.collectionSection} aria-labelledby="collection-title">
        <div className={`${styles.collection} ${styles.shell}`}>
          <div className={styles.collectionHeading}><h2 id="collection-title"><UiText {...copy.collectionTitle} /></h2><p><UiText {...copy.collectionDescription} /></p></div>
          <div className={styles.volumes}>
            {landingVolumes.map((volume) => {
              const label = uiLabel(`${volume.title.zh}笔记`, `${volume.title.en} notes`);
              const card = (
                <figure className={styles.volume} data-landing-reveal="pending" data-landing-volume>
                  <div className={styles.collectionWell}>
                    <span className={styles.boundBook}>
                      <img src={landingImage(volume.cover)} width={528} height={704} loading="lazy" decoding="async" alt="" />
                    </span>
                  </div>
                  <figcaption><div><small className={styles.category}><UiText {...volume.category} /></small><h3><UiText {...volume.title} /></h3><p><UiText {...volume.description} /></p></div><Arrow /></figcaption>
                </figure>
              );
              return <LandingLibraryLink href={volume.href} className={styles.collectionCard} key={volume.href} {...label}
                signedIn={signedIn} onOpen={openLibraryLogin}>
                {card}
              </LandingLibraryLink>;
            })}
          </div>
          <LandingLibraryLink className={styles.collectionLink} signedIn={signedIn} onOpen={openLibraryLogin}><UiText zh="查看全部藏书" en="View all collections" /><Arrow /></LandingLibraryLink>
        </div>
      </section>

      <section id="reflection" className={styles.reflection} aria-labelledby="reflection-title">
        <div className={`${styles.shell} ${styles.reflectionInner}`}>
          <div className={`${styles.reflectionArt} ${styles.reveal}`} data-landing-reveal="visible" aria-hidden="true"><img src={landingImage(landingAssets.book)} width={1536} height={1024} loading="lazy" decoding="async" alt="" /></div>
          <div className={styles.reflectionCopy}>
            <h2 id="reflection-title">
              <span className={`${styles.titleLine} ${styles.lineReveal}`} data-landing-reveal="visible"><UiText zh="记录学习过程，" en="Write it down." /></span>
              <span className={`${styles.titleLine} ${styles.lineReveal}`} data-landing-reveal="visible" style={{ transitionDelay: "90ms" }}><UiText zh="加深理解" en="Understand it better." /></span>
            </h2>
            <p className={styles.fadePart} data-landing-reveal="visible" style={{ transitionDelay: "160ms" }}>
              <UiText zh="学过的知识会渐渐淡忘，而整理笔记的过程，往往也是重新理解的过程。" en="What I’ve learned can fade with time. Writing up my notes often helps me see it more clearly." />
            </p>
            <p className={styles.fadePart} data-landing-reveal="visible" style={{ transitionDelay: "240ms" }}>
              <UiText zh="我把学过的课程、读过的文章和零散的思考收录在这里，随着学习不断补充与修订。方便自己日后查阅，也" en="I keep my course notes, reading and scattered thoughts here, revising them as I learn. I can return to them later and " />
              <strong><UiText zh="分享给志同道合的朋友" en="share them with friends who have similar interests" /></strong><UiText zh="。" en="." />
            </p>
            <span className={`${styles.handwritten} ${styles.handwrittenReveal}`} data-landing-reveal="visible" style={{ transitionDelay: "360ms" }}><UiText zh="积累，沉淀" en="Gather and reflect" /></span>
          </div>
        </div>
      </section>

      <section className={`${styles.questions} ${styles.shell}`} aria-labelledby="questions-title">
        <h2 id="questions-title"><UiText zh="常见问题" en="Frequently asked questions" /></h2>
        <div className={styles.questionList}>{landingQuestions.map((item) => <details key={item.question.en}><summary><span className={styles.questionText}><UiText {...item.question} /></span><span aria-hidden="true">+</span></summary><p><UiText {...item.answer} /></p></details>)}</div>
      </section>

      <footer id="entrance" className={styles.entrance}>
        <ElasticGrid tone="dark" contained />
        <div className={styles.shell}>
          <div className={styles.entranceTop}>
            <div><h2><UiText {...copy.closingTitle} /></h2><p><UiText {...copy.closingDescription} /></p></div>
            <div className={styles.actions}>
              {entrance(styles.goldButton)}
              <button type="button" className={styles.lightAction} onClick={(event) => setAuth({ view: "register", trigger: event.currentTarget })}><UiText {...copy.join} /><Arrow /></button>
            </div>
          </div>
          <div className={styles.footerWordmark} aria-hidden="true">LovisMind<span>↗</span></div>
          <div className={styles.footerMeta}>
            <span>© 2026 LovisMind · <UiText zh="个人知识库" en="Personal knowledge vault" /><br /><UiText zh="正文为个人学习笔记，学术引用请核实原始出处。" en="Personal study notes; please refer to primary sources for formal citation." /></span><a href="#top"><UiText zh="回到页首" en="Back to top" /> ↑</a>
          </div>
        </div>
      </footer>
      {authProps && <LandingAuth {...authProps} />}
    </div>
  );
}
