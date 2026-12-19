"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { LandingPicture } from "./landing-picture";
import { UiText } from "@/components/ui-text";
import { landingCopy, landingScenes } from "./landing-copy";
import styles from "./landing-redesign.module.css";

function SceneImage({ index }: { index: number }) {
  const scene = landingScenes[index];
  return <>
    <LandingPicture name={scene.image} width={1216} height={800} alt={scene.alt} eager={index === 0} />
    {scene.image === "mark" && <div className={styles.annotationDemo} data-story-panel>
      <LandingPicture name="panel" width={430} height={540}
        alt={{ zh: "批注预览，用点积解释投影的垂直条件", en: "A private note explaining perpendicularity using the dot product" }} />
    </div>}
  </>;
}

const loadStoryMotion = () => Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);

export function LandingStory({ paused, loadMotion = loadStoryMotion }: {
  paused: boolean;
  loadMotion?: typeof loadStoryMotion;
}) {
  const [motion, setMotion] = useState<Awaited<ReturnType<typeof loadStoryMotion>> | null>(null);
  const root = useRef<HTMLElement>(null);
  const initialAnchor = useRef<string | null>(null);
  const anchorRestored = useRef(false);

  const restoreInitialAnchor = useCallback(() => {
    if (anchorRestored.current || initialAnchor.current === null) return;
    anchorRestored.current = true;
    if (!initialAnchor.current || location.hash !== initialAnchor.current) return;
    try { document.getElementById(decodeURIComponent(initialAnchor.current.slice(1)))?.scrollIntoView({ behavior: "instant" }); } catch { /* Ignore malformed fragment links. */ }
  }, []);

  useEffect(() => {
    initialAnchor.current ??= location.hash;
    let revision = 0;
    let eligible: boolean | undefined;
    let observer: IntersectionObserver | undefined;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const spacious = matchMedia("(min-width: 761px) and (min-height: 650px), (max-width: 760px) and (min-height: 720px)");
    const update = () => {
      const next = !paused && !reduced.matches && spacious.matches;
      if (eligible === next) return;
      eligible = next;
      const current = ++revision;
      observer?.disconnect();
      setMotion(null);
      const restoreAnchor = () => {
        void document.fonts.ready.then(() => { if (revision === current) restoreInitialAnchor(); });
      };
      if (!next) {
        restoreAnchor();
        return;
      }
      const start = () => {
        if (revision !== current) return;
        observer?.disconnect();
        void loadMotion().then((loaded) => {
          if (revision === current) setMotion(loaded);
        }, restoreAnchor);
      };
      if (typeof IntersectionObserver === "function" && !location.hash && root.current) {
        observer = new IntersectionObserver((entries) => {
          if (entries.some((entry) => entry.isIntersecting)) start();
        }, { rootMargin: "240px 0px" });
        observer.observe(root.current);
      } else {
        start();
      }
    };
    update();
    reduced.addEventListener("change", update);
    spacious.addEventListener("change", update);
    return () => {
      revision++;
      observer?.disconnect();
      reduced.removeEventListener("change", update);
      spacious.removeEventListener("change", update);
    };
  }, [paused, loadMotion, restoreInitialAnchor]);

  useLayoutEffect(() => {
    if (!motion || !root.current) return;
    let live = true;
    const element = root.current;
    const [{ gsap }, { ScrollTrigger }] = motion;
    const context = gsap.context(() => {}, element);
    try {
      gsap.registerPlugin(ScrollTrigger);
      context.add(() => {
        const copies = gsap.utils.toArray<HTMLElement>(`[data-story-copy]`, element);
        const images = gsap.utils.toArray<HTMLElement>(`[data-story-image]`, element);
        const indicators = gsap.utils.toArray<HTMLElement>(`[data-story-indicator]`, element);
        gsap.set(copies.slice(1), { autoAlpha: 0, y: 22 });
        const panel = element.querySelector<HTMLElement>("[data-story-panel]")!;
        gsap.set(images[1], { autoAlpha: 0, y: 12 });
        gsap.set(images[2], { clipPath: "inset(0 100% 0 0)", autoAlpha: 1 });
        gsap.set(panel, { y: 18, autoAlpha: 0 });
        const timeline = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: element.querySelector(`.${styles.storyTrack}`), start: "top top", end: "bottom bottom", scrub: .32, invalidateOnRefresh: true },
        });
        // The last two frames share exactly the same viewport. Wipe only the
        // changed pixels into view, then reveal the real annotation panel.
        timeline.to(images[0], { scale: 1.08, transformOrigin: "15% 50%", autoAlpha: 0, duration: .45 }, .4)
          .to(images[1], { y: 0, autoAlpha: 1, duration: .42, ease: "power2.out" }, .53)
          .to(images[2], { clipPath: "inset(0 0% 0 0)", duration: .55 }, 1.38)
          .to(panel, { y: 0, autoAlpha: 1, duration: .36, ease: "power2.out" }, 1.94);
        for (let i = 0; i < copies.length - 1; i++) {
          const at = i === 0 ? .42 : 1.4;
          timeline.to(copies[i], { autoAlpha: 0, y: -12, duration: .18 }, at)
            .to(copies[i + 1], { autoAlpha: 1, y: 0, duration: .3, ease: "power2.out" }, at + .16)
            .to(indicators[i], { opacity: .25, duration: .2 }, at)
            .to(indicators[i + 1], { opacity: 1, duration: .2 }, at + .12);
        }
        timeline.to({}, { duration: .52 });
      });
    } catch {
      context.revert();
      setMotion(null);
      restoreInitialAnchor();
      return;
    }
    const languageObserver = new MutationObserver(() => ScrollTrigger.refresh());
    languageObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-ui-lang"] });
    void document.fonts.ready.then(() => {
      if (live) { ScrollTrigger.refresh(); restoreInitialAnchor(); }
    });
    return () => { live = false; languageObserver.disconnect(); context.revert(); };
  }, [motion, restoreInitialAnchor]);

  return (
    <section ref={root} id="vault-preview" className={styles.story} data-animated={Boolean(motion)} aria-labelledby="story-title">
      <div className={`${styles.storyIntro} ${styles.shell}`}>
        <h2 id="story-title"><UiText {...landingCopy.storyTitle} /></h2><p><UiText {...landingCopy.storyDescription} /></p>
      </div>
      {motion ? <div className={styles.storyTrack}>
        <div className={`${styles.storyStage} ${styles.shell}`}>
          <div className={styles.storyTextStack}>
            {landingScenes.map((scene, i) => <div className={styles.storyCopy} data-story-copy key={scene.image}>
              <span className={styles.sceneName}><UiText {...scene.name} /></span>
              <h3><UiText {...scene.title} /></h3><p><UiText {...scene.description} /></p>
              <span className={styles.sceneDetail}><UiText {...scene.detail} /></span>
              <div className={styles.sceneProgress} aria-hidden="true">{landingScenes.map((s, j) => <i key={s.image} data-current={i === j} />)}</div>
            </div>)}
            <div className={styles.storyIndicators} aria-hidden="true">{landingScenes.map((s, i) => <i data-story-indicator data-current={i === 0} key={s.image} />)}</div>
          </div>
          <figure className={styles.storyScreen}>
            <div className={styles.screenBar} aria-hidden="true"><span>LovisMind</span><span><UiText zh="MIT 线性代数 · 第 15 讲" en="MIT Linear Algebra · Lecture 15" /></span></div>
            <div className={styles.screenImage}>{landingScenes.map((s, i) => <div data-story-image key={s.image}><SceneImage index={i} /></div>)}</div>
          </figure>
        </div>
      </div> : <div className={`${styles.staticStory} ${styles.shell}`}>
        {landingScenes.map((scene, i) => <article className={styles.storyStep} key={scene.image}>
          <div className={styles.storyCopy}><span className={styles.sceneName}><UiText {...scene.name} /></span><h3><UiText {...scene.title} /></h3><p><UiText {...scene.description} /></p><span className={styles.sceneDetail}><UiText {...scene.detail} /></span></div>
          <figure className={styles.storyScreen}><div className={styles.screenImage}><SceneImage index={i} /></div></figure>
        </article>)}
      </div>}
    </section>
  );
}
