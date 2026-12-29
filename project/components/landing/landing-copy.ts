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
    description: { zh: "课程与专题分门别类，按章节有序编排。支持 3D 书架预览与知识图谱，既可以从头系统学习，也可以直接翻到想了解的部分。", en: "Browse by subject with 3D shelves and a knowledge graph. Start at the beginning or go straight to the chapter you want to learn." },
    detail: { zh: "3D 书架 · 知识图谱 · 章节目录", en: "3D shelves · Knowledge graph · Chapters" },
    image: "shelf",
    alt: { zh: "校内课程 3D 书架上的工科数学分析与其他课程", en: "Engineering Mathematical Analysis and other courses on the 3D library shelf" },
  },
  {
    name: { zh: "02　阅读", en: "02　Read" },
    title: { zh: "理解每一步推导", en: "Follow every derivation" },
    description: { zh: "结合文字、公式、折叠证明与交互式可视化图，拖动参数直观观察变化过程，梳理概念之间的联系。", en: "Read explanations alongside collapsible proofs and interactive visualizations—adjust parameters directly to see how each step works." },
    detail: { zh: "交互可视化 · 公式推导 · 折叠证明", en: "Interactive visuals · Derivations · Collapsible proofs" },
    image: "read",
    alt: { zh: "工科数学分析第 16 讲，带佩亚诺余项的泰勒定理与交互式泰勒逼近图", en: "Lecture 16 of Mathematical Analysis, showing Taylor’s theorem with an interactive approximation figure" },
  },
  {
    name: { zh: "03　批注", en: "03　Annotate" },
    title: { zh: "留下自己的思考", en: "Capture your own insights" },
    description: { zh: "标记重要段落、在文字与公式旁写下疑问和理解，还能一键收藏定理、性质与例题知识卡片，留待日后复习。", en: "Highlight passages, leave private notes beside text or equations, and bookmark theorem or example knowledge cards for later review." },
    detail: { zh: "高亮标记 · 私人批注 · 收藏知识卡片", en: "Highlights · Private notes · Saved study cards" },
    image: "mark",
    alt: { zh: "同一讲中收藏泰勒定理知识卡片并高亮批注余项公式", en: "Bookmarking the Taylor theorem knowledge card and annotating the same lecture" },
  },
] as const;

export const landingVolumes = [
  {
    title: { zh: "C++ 程序设计教程", en: "C++ Programming Tutorial" },
    category: { zh: "校内课程", en: "University course" },
    description: { zh: "从基本语法到函数与指针，结合课堂笔记、代码示例与 OJ 作业解析，理解程序设计的基本方法。", en: "Learn the basics of C++, from syntax to functions and pointers, with class notes, code examples and solutions to online judge assignments." },
    cover: landingAssets.bookCpp, href: "/books/campus-cpp-programming/",
  },
  {
    title: { zh: "MIT 线性代数", en: "MIT Linear Algebra" },
    category: { zh: "公开课程", en: "Open course" },
    description: { zh: "跟随 Gilbert Strang 的课堂，从几何直觉出发，理解矩阵、向量空间与线性变换。", en: "Follow Gilbert Strang’s lectures to build geometric intuition for matrices, vector spaces and linear transformations." },
    cover: landingAssets.bookMath, href: "/books/mit-linear-algebra/",
  },
  {
    title: { zh: "外刊精读", en: "English Close Reading" },
    category: { zh: "精选收录", en: "Selected reading" },
    description: { zh: "对照原文与译文，拆解长难句，积累词汇与表达，了解不同议题与观点。", en: "Compare English articles with Chinese translations, unpack complex sentences and learn expressions in context." },
    cover: landingAssets.bookNews, href: "/books/english-news-reading/",
  },
] as const;

export const landingFeatures = [
  { title: { zh: "高亮、批注与知识卡片", en: "Highlights, notes & study cards" }, description: { zh: "选中文字或公式标记重点、添加私人批注（支持 Markdown、公式与代码），还可一键收藏核心知识卡片。", en: "Highlight text or equations, add private notes with Markdown, math and code, and bookmark core study cards." } },
  { title: { zh: "阅读进度与最近学习", en: "Reading progress & recents" }, description: { zh: "自动记录阅读位置与学习历史，随时从书库续读，也可以在章节内回到上次停留处。", en: "Your place and history are saved automatically. Resume from recent cards or return right to where you left off." } },
  { title: { zh: "交互图解与阅读偏好", en: "Interactive visuals & preferences" }, description: { zh: "核心课程配有折叠证明与交互式可视化图，支持自由调整字号、主题、目录与双语对照阅读。", en: "Core courses include collapsible proofs and interactive figures, plus customizable text size, theme, outline and bilingual view." } },
] as const;

export const landingQuestions = [
  { question: { zh: "这里主要收录哪些内容？", en: "What’s in the library?" }, answer: { zh: "校内课程、公开课、AI 技术与实践、外刊精读，以及个人精选的文章、访谈与演讲。", en: "Notes from university classes and open courses, AI projects, close readings and a selection of articles, interviews and talks." } },
  { question: { zh: "这些笔记是如何整理的？", en: "How are the notes written?" }, answer: { zh: "结合课程讲授、原始资料与个人理解，并借助 AI 工具辅助整理概念、推导与例题，随学习进程持续修订。", en: "Built from lectures, primary materials and my own notes, with AI tools assisting in organizing concepts, derivations and worked examples, revised as I keep learning." } },
  { question: { zh: "可以查看原始资料吗？", en: "Can I consult the original materials?" }, answer: { zh: "文章保留相应的来源链接，方便查阅原始课程、课件与文献。正式引用请以原始资料为准。", en: "Follow the source links to lectures, slides and articles. Please cite the original materials for academic work." } },
] as const;
