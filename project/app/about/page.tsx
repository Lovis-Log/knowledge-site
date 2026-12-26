import { AboutTabs } from "@/components/changelog-view";
import updates from "@/content/updates.json";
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
        en={`${site.name} is Lovis’s personal knowledge base. It collects what I learn in class, through hands-on AI work, and through everyday reading, so I can revisit the ideas and find the originals later.`} /></p>
    </header>
    <div className="prose prose--page"><AboutTabs entries={updates}>
      <AboutSection zh="内容与来源" en="Notes and sources">
        <p><UiText
          zh="书库分为校内课程、专业课程、AI Era 和精选收录。课程按讲次整理笔记、例题和作业，证明与解答可以折叠。五门校内核心课程还配有交互图解和前置知识链接。"
          en="The library covers campus courses, online courses, AI Era, and selected reading. Course books group notes, examples, and homework by lecture. You can expand proofs and solutions. Five core campus courses also include interactive diagrams and links to prerequisites." /></p>
        <p><UiText
          zh="其他内容按主题整理成书，直接收录的文章在目录中标为「原文」。每篇开头的「来源」链接到原文、视频或课件。部分笔记由 AI 辅助整理，引用或使用代码前请核对原始资料。"
          en="Other books are organized by topic. Complete reprints are marked Original in the contents. Sources at the start of a chapter link to the article, video, or slides. AI helped prepare some notes. Check the original before citing a claim or using code." /></p>
      </AboutSection>

      <AboutSection zh="阅读与交流" en="Reading and discussion">
        <p><UiText
          zh="书库顶部的「最近学习」可以接着读，也能查看完整阅读记录。按分类、领域或关键词找书，点书封翻开双页目录，或切换到「知识图谱」查看课程之间的联系。"
          en="Pick up a book from Recent reading or open your full history. Find books by category, field, or keyword. Select a cover to preview the contents on a two-page spread, or explore connections in the Knowledge Graph." /></p>
        <p><UiText
          zh="校内课程分设「课程目录」和「作业目录」。从作业返回时，会直接回到「作业目录」。打开读过的章节，点「继续上次阅读」回到上次停下的位置。阅读时可以调整字号、切换主题和正文语言。点图放大后，手机用双指缩放，电脑用滚轮。长页面右下角的箭头可以回到顶部。"
          en="Campus courses have separate course and homework tabs. Returning from an assignment opens the homework tab. Choose Resume reading to return to your saved position. Adjust text size, theme, or language as you read. Open an image and pinch or use the mouse wheel to zoom. The arrow at the bottom right takes you back to the top." /></p>
        <p><UiText
          zh="点五角星收藏书籍、文章或知识卡片。在头像菜单的「我的收藏」里，可以按分类展开查看。选中文字、代码或公式即可高亮或写批注，支持 Markdown、公式和代码。进度、高亮和批注随账号同步。"
          en="Use the star to save a book, article, or knowledge card. Browse by category in My favorites from the account menu. Select prose, code, or equations to highlight or annotate them. Notes support Markdown, math, and code. Your progress, highlights, and annotations sync across devices." /></p>
        <p><UiText
          zh="「我的批注」按书分组，可以搜索、编辑、删除或跳回原文。想与其他读者讨论，可以在留言板发言。推荐资料或反馈问题，请用「投稿与反馈」。"
          en="My annotations groups notes by book. Search, edit, delete, or jump to the original passage. Join the guestbook to talk with other readers, or use Submissions & feedback to recommend material or report a problem." /></p>
      </AboutSection>

      <AboutSection zh="账号与隐私" en="Accounts and privacy">
        <p><UiText
          zh="新用户验证邮箱后即可注册。老用户先用原用户名和密码登录，绑定邮箱后改用邮箱和原密码登录。邮箱用于登录、身份验证、找回密码和账号管理。"
          en="Verify your email to register. If you have an older account, sign in with your username and password to link an email. Then sign in with that address and your existing password. Your email is used for sign-in, verification, password recovery, and account management." /></p>
        <p><UiText
          zh="本站不会向其他读者公开你的邮箱，也不会出售或擅自披露你的个人信息。密码以加盐哈希保存。收藏和批注归个人账号，投稿和打赏捎信仅本人及管理员可见，留言向站内读者公开。注销会删除账号及个人数据，已独立发布的笔记保留。"
          en="We do not show your email to other readers, sell your personal information, or disclose it without authorization. Passwords are stored as salted hashes. Favorites and annotations are private. Only you and administrators can see your submissions and donation messages. Guestbook posts are visible to readers. Deleting your account removes personal data and leaves independently published notes in place." /></p>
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
        <p className="about-contact"><span className="about__email">aspiration653@gmail.com</span><CopyButton value="aspiration653@gmail.com" /></p>
      </AboutSection>
      <p className="about__back"><Link className="text-link" href="/library/"><UiText zh="← 回到书库" /></Link></p>
    </AboutTabs></div>
  </PageEntry>;
}
