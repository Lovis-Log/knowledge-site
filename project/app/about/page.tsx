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
        zh={<><strong>内容与来源：</strong>书库分为校内课程、专业课程、AI Era 和精选收录。课程按讲次整理课堂笔记、例题与作业，补充关键推导、折叠证明/解答，并在五门校内核心课程中配套交互式可视化图解与前置知识脉络。其他内容按主题整理成书，直接收录的文章在目录中标为「原文」。各篇开头的「来源」提供原文、视频或课件链接。部分笔记由 AI 辅助整理，引用或使用代码前请核对原始资料。</>}
        en={<><strong>Notes &amp; sources: </strong>The library covers campus courses, online courses, AI Era, and selected reading. Course books organize lecture notes, worked examples, and assignments with collapsible proofs and solutions, plus interactive visualizations and prerequisite links across five core campus courses. Other material is grouped by topic, and complete reprints are marked Original in the contents. The Sources section at the start of each chapter links to the original article, video, or slides. Some notes are prepared with AI assistance. Check the original material before citing a claim or using code.</>} /></p>

      <p><UiPair
        zh={<><strong>阅读与交流：</strong>书库顶部展示「最近学习」与完整阅读历史，支持按分类、领域与关键词搜索，点击书封可 3D 翻开目录预览，也可一键切换至交互式「知识图谱」查看课程脉络。点击五角星可收藏书籍、文章或校内课程中的定理/例题知识卡片；打开头像菜单，可在「我的收藏」按大类折叠浏览并直达原处，在「我的批注」以书封分组查看、搜索、编辑、删除批注或跳回原文。校内课程按「课程目录」与「作业目录」分组，从作业返回会自动回到作业目录。阅读进度、高亮和私有批注随账号同步，打开章节后点「继续上次阅读」可平滑回到保存的位置，长页面右下角提供「回到顶部」按钮。正文、代码和公式均支持选区高亮与批注（支持 Markdown、公式与代码），正文配图支持灯箱放大、手机双指缩放与电脑滚轮缩放。阅读时可调整字号、切换深浅主题与双语正文，也可以在留言板交流，或通过投稿推荐资料、反馈问题。</>}
        en={<><strong>Reading &amp; discussion: </strong>The library opens with Recent reading and full reading history, supports category, field, and keyword search, previews books with a 3D double-page spread, and includes an interactive Knowledge Graph of course relationships. Tap the star to save books, articles, or theorem and example knowledge cards from campus courses. From the account menu, browse collapsible groups in My favorites or view book-grouped notes in My annotations to search, edit, delete, or jump back to the source. Campus courses separate Course contents and Homework contents, returning from homework straight to the homework tab. Reading progress, highlights, and private annotations sync with your account; use Resume Reading to scroll smoothly to your saved spot, or tap the floating Back-to-top button on long pages. Highlight and annotate prose, code, and equations with Markdown, math, and code, and inspect images with pinch or wheel zoom. Adjust text size, theme, or reading language, join the guestbook, or send a private submission.</>} /></p>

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
