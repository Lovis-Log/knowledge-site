import { landingAssets } from "@/lib/landing-assets";

export const landingCopy = {
  heroTitle: { zh: "持续学习，", en: "Keep learning." },
  heroAccent: { zh: "沉淀知识。", en: "Build knowledge." },
  heroDescription: { zh: "这里是 Lovis 的个人知识库。整理课堂与公开课的学习笔记，收录外刊精读、AI 实践与个人选读，记录一路积累的知识与思考。", en: "Lovis’s personal knowledge vault brings together notes from university classes and open courses, close readings of English articles, hands-on AI projects and selected reading." },
  enter: { zh: "进入书库", en: "Enter the library" },
  createAccount: { zh: "创建账号", en: "Create an account" },
  join: { zh: "邮箱注册", en: "Sign up by email" },
  storyTitle: { zh: "从书架到页边。", en: "From the shelf to the margin." },
  storyDescription: { zh: "从一门课程开始，循着章节深入阅读，留下自己的理解。", en: "Pick a course, follow the chapters and add your own notes as you go." },
  collectionTitle: { zh: "书架一角。", en: "A corner of the library." },
  collectionDescription: { zh: "从程序设计到数学与语言学习，挑选三本不同方向的笔记。", en: "Three selections from the shelves, covering programming, mathematics and English." },
  closingTitle: { zh: "从这里，开始阅读。", en: "Start reading here." },
  closingDescription: { zh: "验证邮箱并注册，登录即可进入书库。", en: "Verify your email to create an account, then sign in to enter the library." },
} as const;

export const landingScenes = [
  {
    name: { zh: "01　选书", en: "01　Browse" },
    title: { zh: "找到感兴趣的内容", en: "Find a course" },
    description: { zh: "课程与专题分门别类，按章节有序编排。既可以从头学习，也可以直接翻到想了解的部分。", en: "Browse by subject. Start at the beginning or go straight to the chapter that interests you." },
    detail: { zh: "主题书架 · 章节目录 · 原始资料", en: "Subjects · Chapters · Sources" },
    image: "shelf",
    alt: { zh: "专业课程书架上的 MIT 线性代数与其他课程", en: "MIT Linear Algebra on the course shelf" },
  },
  {
    name: { zh: "02　阅读", en: "02　Read" },
    title: { zh: "理解每一步推导", en: "Follow the reasoning" },
    description: { zh: "结合文字、公式与图示，从直观认识到严谨推导，梳理概念之间的联系。", en: "Read the explanation alongside the diagram. See how a geometric idea leads to each step in the derivation." },
    detail: { zh: "几何直观 · 公式推导 · 例题解析", en: "Diagrams · Derivations · Worked examples" },
    image: "read",
    alt: { zh: "MIT 线性代数第 15 讲，向量投影到直线的示意图与公式", en: "Lecture 15 of MIT Linear Algebra, with a diagram and equations for projection onto a line" },
  },
  {
    name: { zh: "03　批注", en: "03　Annotate" },
    title: { zh: "留下自己的思考", en: "Add your own thoughts" },
    description: { zh: "标记重要的段落，在文字与公式旁写下疑问和理解，留待日后重读。", en: "Highlight a passage and leave a question or an explanation beside the text or equation for your next reading." },
    detail: { zh: "高亮标记 · 私人批注 · 实时保存", en: "Highlights · Private notes · Autosave" },
    image: "mark",
    alt: { zh: "同一段推导中高亮的误差向量垂直条件", en: "The perpendicularity condition highlighted in the same derivation" },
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
  { title: { zh: "高亮与批注", en: "Highlights and notes" }, description: { zh: "选中文字或公式，标记重点，随时添加私人批注。支持 Markdown、数学公式与代码。", en: "Highlight text or equations and add private notes with Markdown, math and code." } },
  { title: { zh: "阅读进度", en: "Reading progress" }, description: { zh: "自动记录阅读位置，下次打开时，可以从篇首重读，也可以接着上次的进度继续。", en: "Your place is saved automatically. Start again from the top or choose Resume reading to return to the passage." } },
  { title: { zh: "阅读偏好", en: "Reading preferences" }, description: { zh: "自由调整字号、主题与篇内目录。部分文章提供中英文版本，方便对照阅读。", en: "Adjust the text size, theme and outline. For bilingual articles, switch between Chinese and English." } },
] as const;

export const landingQuestions = [
  { question: { zh: "这里主要收录哪些内容？", en: "What’s in the library?" }, answer: { zh: "校内课程、公开课、AI 技术与实践、外刊精读，以及个人精选的文章、访谈与演讲。", en: "Notes from university classes and open courses, AI projects, close readings and a selection of articles, interviews and talks." } },
  { question: { zh: "这些笔记是如何整理的？", en: "How are the notes written?" }, answer: { zh: "结合课程讲授、原始资料与个人理解，整理概念、推导、例题及相关思考，并随学习进程持续修订。", en: "I use lectures and original materials to explain concepts, work through examples and record my own observations. I revise the notes as I learn." } },
  { question: { zh: "可以查看原始资料吗？", en: "Can I consult the original materials?" }, answer: { zh: "文章保留相应的来源链接，方便查阅原始课程、课件与文献。正式引用请以原始资料为准。", en: "Follow the source links to lectures, slides and articles. Please cite the original materials for academic work." } },
  { question: { zh: "我的阅读记录和批注会公开吗？", en: "Can others see my progress or annotations?" }, answer: { zh: "不会。阅读进度、高亮与批注按个人账号保存，仅自己可见。", en: "No. Your reading progress, highlights and annotations are private to your account." } },
  { question: { zh: "如何进入书库？", en: "How do I enter the library?" }, answer: { zh: "使用邮箱注册并完成验证，登录后即可阅读。", en: "Sign up with your email address, verify it and sign in to read." } },
] as const;
