import { landingAssets } from "@/lib/landing-assets";

export const landingCopy = {
  heroTitle: { zh: "持续学习，", en: "Keep learning." },
  heroAccent: { zh: "沉淀知识。", en: "Build knowledge." },
  enter: { zh: "进入书库", en: "Enter the library" },
  createAccount: { zh: "创建账号", en: "Create an account" },
  join: { zh: "邮箱注册", en: "Sign up by email" },
  storyTitle: { zh: "从书架到页边。", en: "From the shelf to the margin." },
  collectionTitle: { zh: "书架一角。", en: "A corner of the library." },
  closingTitle: { zh: "从这里，开始阅读。", en: "Start reading here." },
} as const;

export const landingStoryCourse = {
  zh: "工科数学分析 · 第 16 讲",
  en: "Mathematical Analysis · Lecture 16",
} as const;

export const landingScenes = [
  {
    name: { zh: "01　选书", en: "01　Browse" },
    title: { zh: "找到想学习的内容", en: "Find what you want to learn" },
    description: { zh: "课程与专题分门别类，按章节有序编排，支持 3D 书架预览与知识图谱。", en: "Organized by subject and chapter, with 3D shelves and a knowledge graph." },
    detail: { zh: "3D 书架 · 知识图谱 · 章节目录", en: "3D shelves · Knowledge graph · Chapters" },
    image: "shelf",
    alt: { zh: "校内课程 3D 书架上的工科数学分析与其他课程", en: "Engineering Mathematical Analysis and other courses on the 3D library shelf" },
  },
  {
    name: { zh: "02　阅读", en: "02　Read" },
    title: { zh: "理解每一步推导", en: "Follow every derivation" },
    description: { zh: "结合文字、公式、折叠证明与交互可视化图，直观理解关键推导。", en: "Follow formulas, collapsible proofs, and interactive visuals step by step." },
    detail: { zh: "交互可视化 · 公式推导 · 折叠证明", en: "Interactive visuals · Derivations · Collapsible proofs" },
    image: "read",
    alt: { zh: "工科数学分析第 16 讲，带佩亚诺余项的泰勒定理与交互式泰勒逼近图", en: "Lecture 16 of Mathematical Analysis, showing Taylor’s theorem with an interactive approximation figure" },
  },
  {
    name: { zh: "03　批注", en: "03　Annotate" },
    title: { zh: "留下自己的思考", en: "Capture your own insights" },
    description: { zh: "高亮重点、在段落与公式旁写私人批注，并一键收藏知识卡片与题目。", en: "Highlight passages, leave private notes beside equations, and save study cards." },
    detail: { zh: "高亮标记 · 私人批注 · 收藏知识卡片", en: "Highlights · Private notes · Saved study cards" },
    image: "mark",
    alt: { zh: "同一讲中收藏泰勒定理知识卡片并高亮批注余项公式", en: "Bookmarking the Taylor theorem knowledge card and annotating the same lecture" },
  },
] as const;

export const landingVolumes = [
  {
    title: { zh: "C++ 程序设计教程", en: "C++ Programming Tutorial" },
    category: { zh: "校内课程", en: "University course" },
    description: { zh: "从基本语法到函数与指针，结合课堂笔记、代码示例与 OJ 解析。", en: "From C++ syntax to functions and pointers, with class notes, code examples, and OJ solutions." },
    cover: landingAssets.bookCpp, href: "/books/campus-cpp-programming/",
  },
  {
    title: { zh: "MIT 线性代数", en: "MIT Linear Algebra" },
    category: { zh: "公开课程", en: "Open course" },
    description: { zh: "跟随 Gilbert Strang 的课堂，从几何直觉理解矩阵、向量空间与线性变换。", en: "Follow Gilbert Strang’s lectures to build geometric intuition for matrices and vector spaces." },
    cover: landingAssets.bookMath, href: "/books/mit-linear-algebra/",
  },
  {
    title: { zh: "外刊精读", en: "English Close Reading" },
    category: { zh: "精选收录", en: "Selected reading" },
    description: { zh: "中英对照精读外刊，拆解长难句并积累地道表达。", en: "Bilingual close reading of English articles with sentence breakdowns and expressions." },
    cover: landingAssets.bookNews, href: "/books/english-news-reading/",
  },
] as const;

export const landingFeatures = [
  { title: { zh: "高亮、批注与知识卡片", en: "Highlights, notes & study cards" }, description: { zh: "选中文字或公式即可高亮、写批注（支持 Markdown、公式与代码），或收藏知识卡片与题目。", en: "Highlight text or equations, write Markdown and LaTeX notes, or save study cards." } },
  { title: { zh: "阅读进度与最近学习", en: "Reading progress & recents" }, description: { zh: "自动记录阅读位置与学习历史，随时续读。", en: "Progress and history sync automatically so you can resume right where you left off." } },
  { title: { zh: "交互图解与阅读偏好", en: "Interactive visuals & preferences" }, description: { zh: "配备折叠证明与交互图解，可自由切换字号、主题、目录与双语阅读。", en: "Collapsible proofs and interactive figures, plus flexible text size, theme, outline, and bilingual view." } },
] as const;

export const landingQuestions = [
  { question: { zh: "这里主要收录哪些内容？", en: "What’s in the library?" }, answer: { zh: "校内课程、公开课、AI 技术实践、外刊精读，以及个人精选文章与访谈。", en: "University courses, open courses, AI practice, English close reading, and selected articles." } },
  { question: { zh: "这些笔记是如何整理的？", en: "How are the notes written?" }, answer: { zh: "基于课程讲授、原始资料与个人理解整理，并借助 AI 辅助梳理推导与例题，持续修订。", en: "Compiled from lectures, primary sources, and personal notes with AI assistance, revised as I learn." } },
  { question: { zh: "可以查看原始资料吗？", en: "Can I consult the original materials?" }, answer: { zh: "每篇开头均附原始来源链接；学术引用请以原始资料为准。", en: "Every chapter links to its original sources; please cite primary materials for academic work." } },
] as const;
