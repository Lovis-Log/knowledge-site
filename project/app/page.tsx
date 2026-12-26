import { LandingPage } from "@/components/landing/landing-page";

const heroPreload = `(function(){try{var d=document.documentElement.dataset;var v=(d.uiLang==="zh"?"zh":"en")+"-"+(d.theme==="dark"?"dark":"light");var h=document.head;["campus","phone","excerpt"].forEach(function(n,i){var l=document.createElement("link");l.rel="preload";l.as="image";l.href="/images/landing/"+n+"-"+v+".webp?v=${process.env.LANDING_REVISION}";if(i===0)l.fetchPriority="high";h.appendChild(l);});}catch(e){}})();`;

export default function HomePage() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: heroPreload }} />
      <LandingPage />
    </>
  );
}
