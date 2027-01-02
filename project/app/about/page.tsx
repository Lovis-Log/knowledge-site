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
  description: `关于 ${site.name} 的内容来源、账号隐私与联系方式。`,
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
        zh={`${site.name} 是 Lovis 的个人知识库，记录课堂、AI 实践与日常阅读中的所学，便于复习与查回原文。`}
        en={`${site.name} is Lovis’s personal knowledge base for class notes, AI practice, and everyday reading.`} /></p>
    </header>
    <div className="prose prose--page"><AboutTabs>
      <AboutSection zh="内容与来源" en="Notes and sources">
        <p><UiText
          zh="书库分为校内课程、专业课程、AI Era 与精选收录四类。课程笔记含例题、作业与试卷解析，证明与解答默认折叠；外刊精读提供逐段译文与表达卡片。"
          en="The library spans Campus Courses, Courses, AI Era, and Selected Reading, with collapsible solutions in course notes and per-paragraph translations plus expression cards in close reading." /></p>
        <p><UiText
          zh="标为「原文」的篇目保留原始阅读体验，篇首「来源」指向原文、视频或课件。部分笔记由 AI 辅助整理，引用或使用代码前请核对原始资料。"
          en="Reprints are marked Original; chapter sources link to the article, video, or slides. Some notes were organized with AI—verify against the original before citing or reusing code." /></p>
      </AboutSection>

      <AboutSection zh="阅读与交流" en="Reading and discussion">
        <p><UiText
          zh="可收藏书籍、文章、知识卡片与题目，选中文字、公式或代码即可高亮或批注，随账号跨设备同步。"
          en="Star books, articles, cards, or questions, and select text, equations, or code to highlight or annotate—synced across devices." /></p>
        <p><UiText
          zh="「留言板」供读者交流与回复；推荐资料或反馈问题请使用顶栏「投稿与反馈」。"
          en="Talk with other readers in the guestbook, or use Submissions & feedback in the header to suggest material or report an issue." /></p>
      </AboutSection>

      <AboutSection zh="账号与隐私" en="Accounts and privacy">
        <p><UiText
          zh="使用邮箱验证码注册与找回密码，邮箱仅用于登录、验证与账号管理；本站不会公开、出售或擅自披露你的邮箱，密码以加盐哈希保存。"
          en="Register and reset passwords via email code; your email is used only for sign-in, verification, and account management, never shown to other readers or disclosed without authorization. Passwords are stored as salted hashes." /></p>
        <p><UiText
          zh="收藏、进度、高亮与批注仅本人账号可见；投稿、反馈与打赏捎信仅本人及管理员可见，留言向站内读者公开。注销会永久删除账号及个人数据，已独立发布的笔记保留。"
          en="Favorites, progress, highlights, and annotations are visible only to your own account; submissions, feedback, and donation messages only to you and administrators, while guestbook posts are visible to signed-in readers. Deleting your account removes personal data permanently but leaves independently published notes in place." /></p>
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
        zh={<>本站为基于公开课程资料与个人学习整理的自整理笔记，版权归原作者所有；如认为侵权或需更正，请来信联系删除。</>}
        en={<>Personal notes based on public course materials and independent study; copyright remains with the original authors. Rights holders may write to request removal or correction.</>} /></p>
      </AboutSection>
      <AboutSection zh="联系站主" en="Contact">
        <p className="about-contact"><span className="about__email">contact@lovismind.top</span><CopyButton value="contact@lovismind.top" /></p>
      </AboutSection>
      <p className="about__back"><Link className="text-link" href="/library/"><UiText zh="← 回到书库" /></Link></p>
    </AboutTabs></div>
  </PageEntry>;
}
