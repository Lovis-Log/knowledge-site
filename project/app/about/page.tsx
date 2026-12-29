import { AboutTabs } from "@/components/changelog-view";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ReaderLink as Link } from "@/components/navigation-feedback";
import { PageEntry } from "@/components/page-entry";
import { site } from "@/lib/site";
import { UiText, UiPair } from "@/components/ui-text";
import { CopyButton } from "@/components/copy-button";
import { PageHeading } from "@/components/page-heading";

export const metadata: Metadata = {
  title: "关于",
  description: `关于 ${site.name} 的学习笔记、阅读功能与联系方式。`,
};

function HomeLink({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}

function AboutSection({ zh, en, children }: { zh: string; en: string; children: ReactNode }) {
  return <section className="about-section">
    <h2><UiText zh={zh} en={en} /></h2>
    <div>{children}</div>
  </section>;
}

export default function AboutPage() {
  return <PageEntry className="shell about">
    <header className="page-header">
      <p className="eyebrow"><UiText zh="关于" /></p>
      <PageHeading kind="about" zh="关于这个网站" en="About this website" />
      <p className="page-lede"><UiText
        zh={`${site.name} 是 Lovis 的个人知识库，记录我在课堂、AI 实践和日常阅读中学到的东西，也方便日后复习和查找原文。`}
        en={`${site.name} is Lovis’s personal knowledge base. It collects what I learn in class, through hands-on AI work, and through everyday reading, so I can revisit ideas and locate originals later.`} /></p>
    </header>
    <div className="prose prose--page"><AboutTabs>
      <AboutSection zh="内容与来源" en="Notes and sources">
        <p><UiText
          zh="书库分为校内课程、专业课程、AI Era 和精选收录四个大类。校内与专业课程按讲次整理课堂笔记、例题、作业与试卷解析，证明与解答默认折叠，并配有教学图解、前置知识链接与交互式实验画布；外刊精读提供逐段折叠译文、地道表达与术语知识卡片。"
          en="The library spans Campus Courses, Courses, AI Era, and Selected Reading. Course books organize notes, examples, homework, and exams with collapsible proofs and solutions, diagrams, prerequisite links, and interactive canvases. Close-reading articles pair each English paragraph with a collapsible Chinese translation and saveable expression cards." /></p>
        <p><UiText
          zh="直接收录的文章在目录中标为「原文」，保持纯粹阅读体验。每篇开头的「来源」链接到原文、视频或课件。部分笔记由 AI 辅助整理，引用或使用代码前请核对原始资料。"
          en="Complete reprints are marked Original in the contents for distraction-free reading. Sources at the start of each chapter link to the article, video, or slides. AI helped organize some notes; verify against the original before citing claims or reusing code." /></p>
      </AboutSection>

      <AboutSection zh="阅读与交流" en="Reading and discussion">
        <p><UiText
          zh="书库顶部的「最近学习」和「全部记录」方便续读与按书筛选历史；书架支持分类、领域与关键词搜索、3D 翻页双页目录预览，以及查看课程先修脉络的交互式知识图谱。"
          en="Recent reading and All history at the top of the library let you pick up where you left off or filter past sessions. Browse shelves by section, discipline, or search, flip open a 3D two-page contents spread, or switch to the Knowledge Graph to trace prerequisites." /></p>
        <p><UiText
          zh="校内课程分设「课程目录」「作业目录」和「试卷目录」，从作业或试卷返回时自动回到对应分组。阅读页支持一键展开或收起全部折叠块、切换主题、桌面端字号与双语对照、点击配图缩放浏览，以及右下角快速回顶。"
          en="Campus courses separate Course, Homework, and Exam tabs and remember your tab when you return. Chapters offer one-click expand/collapse all, theme, desktop text size, bilingual switching, lightbox image zoom, and a quick back-to-top button." /></p>
        <p><UiText
          zh="点五角星可收藏书籍、文章、知识卡片与独立题目；在「我的收藏」与「我的批注」里，均按大类、书籍与章节逐级折叠并支持全文搜索。选中文字、公式或代码即可高亮或写批注，桌面批注浮窗支持四边四角直接拖动缩放，支持 Markdown、公式与代码实时排版，全部数据随账号跨设备同步。"
          en="Star books, articles, knowledge cards, or individual questions. Both My favorites and My annotations fold by category, book, and chapter with live search. Select text, equations, or code to highlight or annotate in a resizable floating panel supporting live Markdown, math, and code—synced across devices." /></p>
        <p><UiText
          zh="想与其他读者交流，可以在「留言板」发言与回复；推荐资料或反馈问题，可使用顶栏的「投稿与反馈」。"
          en="Join the guestbook to talk with other readers, or use Submissions & feedback in the header to suggest material or report an issue." /></p>
      </AboutSection>

      <AboutSection zh="账号与隐私" en="Accounts and privacy">
        <p><UiText
          zh="通过邮箱验证码即可注册账号，使用邮箱和密码登录，忘记密码同样通过邮箱验证码重置。邮箱仅用于登录、身份验证、找回密码与账号管理。"
          en="Register with an email verification code, sign in with your email and password, and reset your password via email code when needed. Your email is used strictly for sign-in, verification, password recovery, and account management." /></p>
        <p><UiText
          zh="本站不会向其他读者公开你的邮箱，也不会出售或擅自披露你的个人信息。密码以加盐哈希保存。收藏、进度、高亮和批注归个人私有，投稿和打赏捎信仅本人及管理员可见，留言向站内读者公开。注销会永久删除账号及个人数据，已独立发布的笔记保留。"
          en="We never show your email to other readers, sell your personal information, or disclose it without authorization. Passwords are stored as salted hashes. Favorites, progress, highlights, and annotations are private. Only you and administrators can see your submissions and donation messages. Guestbook posts are visible to signed-in readers. Deleting your account permanently removes personal data while leaving independently published notes in place." /></p>
      </AboutSection>

      <AboutSection zh="技术架构" en="Built with">
        <p>Next.js · React · TypeScript · Cloudflare Pages · Cloudflare Workers · Cloudflare D1</p>
        <p><HomeLink href="https://github.com/Lovis-Log/knowledge-site.git"><UiText zh="在 GitHub 查看源码 ↗" en="View source on GitHub ↗" /></HomeLink></p>
      </AboutSection>

      <AboutSection zh="主要资料来源" en="Main sources">
        <p className="about__links"><UiPair
        zh={<><HomeLink href="https://www.youtube.com/">YouTube</HomeLink>、<HomeLink href="https://www.douyin.com/">Douyin</HomeLink>、<HomeLink href="https://www.bilibili.com/">Bilibili</HomeLink>、<HomeLink href="https://x.com/">X</HomeLink>、<HomeLink href="https://book.oiloil.org/">book.oiloil.org</HomeLink>、<HomeLink href="https://onsin.top/">onsin.top</HomeLink>、<HomeLink href="https://www.bbc.com/">BBC</HomeLink>、<HomeLink href="https://www.theguardian.com/">The Guardian</HomeLink>，以及学校上课课件。</>}
        en={<><HomeLink href="https://www.youtube.com/">YouTube</HomeLink>, <HomeLink href="https://www.douyin.com/">Douyin</HomeLink>, <HomeLink href="https://www.bilibili.com/">Bilibili</HomeLink>, <HomeLink href="https://x.com/">X</HomeLink>, <HomeLink href="https://book.oiloil.org/">book.oiloil.org</HomeLink>, <HomeLink href="https://onsin.top/">onsin.top</HomeLink>, <HomeLink href="https://www.bbc.com/">BBC</HomeLink>, <HomeLink href="https://www.theguardian.com/">The Guardian</HomeLink>, and slides from my university classes.</>} /></p>
        <p className="about__note"><UiPair
        zh={<>本站笔记基于公开课程、公开资料与个人学习整理，版权归原作者所有。版权方可来信联系删除。</>}
        en={<>These notes draw on public courses, documentation, and my own study. Copyright remains with the original authors; rights holders may contact me for removal.</>} /></p>
      </AboutSection>
      <AboutSection zh="联系站主" en="Contact">
        <p className="about-contact"><span className="about__email">contact@lovismind.top</span><CopyButton value="contact@lovismind.top" /></p>
      </AboutSection>
      <p className="about__back"><Link className="text-link" href="/library/"><UiText zh="← 回到书库" /></Link></p>
    </AboutTabs></div>
  </PageEntry>;
}
