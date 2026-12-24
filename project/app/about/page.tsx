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
      <p><UiPair
        zh={<><strong>内容与来源：</strong>书库分为校内课程、专业课程、AI Era 和精选收录。课程按讲次整理课堂笔记、例题与作业，并补充关键推导和证明。其他内容按主题整理成书，直接收录的文章在目录中标为「原文」。各篇开头的「来源」提供原文、视频或课件链接。部分笔记由 AI 辅助整理，引用或使用代码前请核对原始资料。</>}
        en={<><strong>Notes &amp; sources: </strong>The library covers campus courses, online courses, AI Era, and selected reading. Course books organize lecture notes, worked examples, and assignments, with extra steps and proofs where needed. Other material is grouped by topic, and complete reprints are marked Original in the contents. The Sources section at the start of each chapter links to the original article, video, or slides. Some notes are prepared with AI assistance. Check the original material before citing a claim or using code.</>} /></p>

      <p><UiPair
        zh={<><strong>阅读与交流：</strong>可按书名、章节或标签搜索，点击五角星收藏书籍或文章。打开头像菜单，可在「我的收藏」按分类查看收藏，在「我的批注」搜索、编辑、删除批注或跳回原文。校内课程按「课程目录」与「作业目录」分组，从作业返回会自动回到作业目录。阅读进度、高亮和私有批注随账号同步。打开章节后，点「继续上次阅读」可回到保存的位置。正文、代码和公式都支持选区高亮与批注，批注可加标题，并支持 Markdown、公式与代码。正文配图可点击放大，支持手机双指缩放、电脑滚轮缩放及点击图外空白退出。阅读时可调整字号、切换主题和双语正文，也可以在留言板交流，或通过投稿推荐资料、反馈问题。</>}
        en={<><strong>Reading &amp; discussion: </strong>Search by book, chapter, or tag. Tap the star to save a book or article. Open the account menu to browse My favorites by category or use My annotations to search, edit, delete and jump back to the source. Campus courses separate Course contents and Homework contents, and returning from a homework chapter takes you straight back to the homework list. Reading progress, highlights, and private annotations sync with your account. After opening a chapter, choose Resume Reading to return to your saved position. Highlight and annotate selections in prose, code, and equations with optional titles, Markdown, math, and code. Tap any article image to inspect it with pinch-to-zoom on phones, scroll-wheel zoom on desktop, and tap outside to close. Adjust text size, theme, or reading language, join the guestbook, or send a private submission.</>} /></p>

      <p><UiPair
        zh={<><strong>账号与隐私：</strong>新用户验证邮箱后即可注册。老用户请先用原用户名和密码登录，绑定邮箱后改用邮箱和原密码登录。邮箱用于登录、身份验证、找回密码和账号管理。本站不会向其他读者公开你的邮箱，也不会出售或擅自披露你的个人信息。密码以加盐哈希保存。收藏和批注归个人账号，投稿和打赏捎信仅本人及管理员可见，留言向站内读者公开。注销会删除账号及个人数据，已独立发布的笔记保留。</>}
        en={<><strong>Accounts &amp; privacy: </strong>Verify your email to register. If you have an older account, sign in with your original username and password to link an email. Then use that address and your existing password to sign in. We use your email for sign-in, identity verification, password recovery and account management. We will not show your email to other readers, sell your personal information or disclose it without authorization. Passwords are stored as salted hashes. Favorites and annotations are private to your account. Only you and administrators can see your submissions and donation messages. Guestbook posts are visible to readers. Deletion removes your account and personal data; independently published notes remain.</>} /></p>

      <p className="about-tech"><strong><UiText zh="技术架构：" en="Built with: " /></strong>{['Next.js', 'React', 'TypeScript', 'Cloudflare Pages', 'Cloudflare Workers', 'Cloudflare D1'].map(technology => <span key={technology}>{technology}</span>)}</p>

      <p><strong><UiText zh="邮箱联系站主" en="Email the site owner" /></strong><UiText zh="：" en=": " /><span className="about__email">aspiration653@gmail.com</span>{" "}<CopyButton value="aspiration653@gmail.com" /></p>
      <p className="about__source"><strong><UiText zh="源码" en="Source code" /></strong><UiText zh="：" en=": " /><HomeLink href="https://github.com/Lovis-Log/knowledge-site.git">GitHub ↗</HomeLink></p>
      <p className="about__links"><UiPair
        zh={<><strong>主要资料来源：</strong><HomeLink href="https://www.youtube.com/">YouTube</HomeLink>、<HomeLink href="https://www.douyin.com/">Douyin</HomeLink>、<HomeLink href="https://www.bilibili.com/">Bilibili</HomeLink>、<HomeLink href="https://x.com/">X</HomeLink>、<HomeLink href="https://book.oiloil.org/">book.oiloil.org</HomeLink>、<HomeLink href="https://onsin.top/">onsin.top</HomeLink>、<HomeLink href="https://www.bbc.com/">BBC</HomeLink>、<HomeLink href="https://www.theguardian.com/">The Guardian</HomeLink>，以及学校上课课件。</>}
        en={<><strong>Main sources: </strong><HomeLink href="https://www.youtube.com/">YouTube</HomeLink>, <HomeLink href="https://www.douyin.com/">Douyin</HomeLink>, <HomeLink href="https://www.bilibili.com/">Bilibili</HomeLink>, <HomeLink href="https://x.com/">X</HomeLink>, <HomeLink href="https://book.oiloil.org/">book.oiloil.org</HomeLink>, <HomeLink href="https://onsin.top/">onsin.top</HomeLink>, <HomeLink href="https://www.bbc.com/">BBC</HomeLink>, <HomeLink href="https://www.theguardian.com/">The Guardian</HomeLink>, and slides from my university classes.</>} /></p>
      <p className="about__note"><UiPair
        zh={<>内容来源与版权：本站笔记基于公开课程、公开资料与个人学习整理，版权归原作者所有；如版权方要求，请来信联系删除。</>}
        en={<>Sources &amp; copyright: These notes draw on public courses, documentation, and my own study. Copyright remains with the original authors; rights holders may contact me for removal.</>} /></p>
      <p className="about__back"><Link className="text-link" href="/library/"><UiText zh="← 回到书库" /></Link></p>
    </AboutTabs></div>
  </PageEntry>;
}
