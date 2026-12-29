import { test } from "node:test";
import assert from "node:assert/strict";
import { getAdjacentChapters, getAllBooks, getLibrarySections } from "../../content/index";
import { chapterHeading, chapterNumberLabel, chapterPagerLabel } from "../../lib/chapter-label";

test("campus course keeps explicit course and homework groups with independent numbering", () => {
  const book = getAllBooks().find((item) => item.slug === "campus-mathematical-analysis");
  assert.ok(book, "campus book is loaded");
  assert.equal(book.studyPeriod, "大一");
  assert.equal(book.author, undefined, "cloud storage is not the course author");
  assert.equal(book.contentType, "reference");
  assert.deepEqual(
    book.groups?.map((group) => group.heading),
    ["课程目录", "作业目录", "试卷目录"],
  );
  assert.equal(book.chapters.length, 49);
  assert.equal(book.chapters.filter(chapter => chapter.group === "exam").length, 4);

  const courses = book.chapters.filter((chapter) => chapter.group === "course");
  const homework = book.chapters.filter((chapter) => chapter.group === "homework");
  assert.equal(courses.length, 30);
  assert.equal(homework.length, 15);
  assert.equal(courses[0].slug, "00-course-introduction");
  assert.deepEqual(courses.slice(-5).map(({ slug }) => slug), [
    "25-fundamental-theorem-of-calculus", "26-improper-integrals", "27-geometric-applications", "28-physical-applications", "29-numerical-integration",
  ]);
  assert.equal(chapterNumberLabel(courses.at(-1)!), "29");
  assert.equal(getAdjacentChapters(book.slug, "23-indefinite-integrals").next?.slug, "24-definite-integrals");
  assert.equal(getAdjacentChapters(book.slug, "24-definite-integrals").next?.slug, "25-fundamental-theorem-of-calculus");
  assert.equal(chapterNumberLabel(courses[0]), "00");
  assert.deepEqual(
    homework.map((chapter) => chapterNumberLabel(chapter)),
    ["01", "02", "03", "04", "05", "06", "07", "测验", "08", "测验 1", "阶段测试", "09", "10", "总习题二", "总习题四"],
  );
  // The file order stays stable in `number`, but homework never reads as chapter 24.
  assert.deepEqual(
    homework.map((chapter) => chapter.number),
    [24, 25, 26, 27, 28, 29, 30, 31, 32, 34, 35, 37, 42, 43, 44],
  );
  assert.equal(homework[7].slug, "31-classroom-quiz");
  assert.equal(homework[8].slug, "32-homework-08");
  assert.equal(chapterHeading(homework[8], book.groups), "作业 08");
  assert.deepEqual(homework.slice(-2).map(({ slug }) => slug), [
    "43-chapter-02-exercises", "44-chapter-04-exercises",
  ]);
  const homework10 = homework[12];
  assert.equal(homework10.slug, "42-homework-10");
  assert.equal(chapterHeading(homework10, book.groups), "作业 10");
  const homework9 = homework[11];
  assert.equal(homework9.slug, "37-homework-09");
  assert.equal(chapterHeading(homework9, book.groups), "作业 09");
  assert.equal(chapterHeading(homework[0], book.groups), "作业 01");
  assert.equal(chapterHeading(courses[1], book.groups), "课程 01");
  assert.equal(chapterPagerLabel(homework[0], book.groups), "作业 01");
});

test("books without groups keep their original single list and numbering", () => {
  const book = getAllBooks().find((item) => item.slug === "mit-linear-algebra");
  assert.ok(book);
  assert.equal(book.studyPeriod, undefined);
  assert.equal(book.groups, undefined);
  assert.equal(chapterNumberLabel(book.chapters[0]), "00");
  assert.equal(chapterHeading(book.chapters[0]), "第 00 章");
  assert.equal(chapterPagerLabel(book.chapters[0]), "00");
  assert.ok(book.chapters.every((chapter) => !chapter.group && !chapter.displayNumber));
});

test("campus section sorts first and shows no subcategories", () => {
  const sections = getLibrarySections();
  assert.deepEqual(
    sections.map((section) => section.slug),
    ["campus-courses", "courses", "ai-era", "curated"],
  );
  const campus = sections[0];
  assert.equal(campus.groupByCategory, false);
  assert.deepEqual(campus.books.map((book) => book.slug).sort(), [
    "campus-basic-physics",
    "campus-cpp-programming",
    "campus-discrete-mathematics",
    "campus-engineering-drawing",
    "campus-linear-algebra-analytic-geometry",
    "campus-mathematical-analysis",
  ]);
  const updateDates = campus.books.map((book) => book.updatedAt);
  assert.deepEqual(updateDates, [...updateDates].sort((a, b) => b.localeCompare(a)));
  assert.deepEqual(campus.preview.map((book) => book.slug), ["campus-discrete-mathematics", "campus-cpp-programming", "campus-mathematical-analysis", "campus-linear-algebra-analytic-geometry"]);
  for (const slug of ["campus-cpp-programming", "campus-linear-algebra-analytic-geometry"]) {
    const book = campus.books.find((item) => item.slug === slug)!;
    assert.equal(book.author, undefined, slug);
    assert.ok(book.chapters.some((chapter) => chapter.sources.some((source) => new URL(source.url).hostname === "docs.google.com")), slug);
  }
});

test("linear algebra keeps the courseware exercises and ten image-based homework entries alongside the review and exam", () => {
  const book = getAllBooks().find((item) => item.slug === "campus-linear-algebra-analytic-geometry");
  assert.ok(book, "new campus book is loaded");
  assert.equal(book.studyPeriod, "大一");
  assert.equal(book.category, "campus-courses");
  assert.equal(book.title, "线性代数与解析几何");
  assert.equal(book.contentType, "reference");
  assert.deepEqual(
    book.groups?.map((group) => [group.id, group.heading]),
    [["course", "课程目录"], ["homework", "作业目录"], ["exam", "试卷目录"]],
  );
  assert.equal(book.chapters.length, 42);

  const courses = book.chapters.filter((chapter) => chapter.group === "course");
  const homework = book.chapters.filter((chapter) => chapter.group === "homework");
  assert.equal(courses.length, 28);
  assert.equal(homework.length, 10);
  assert.deepEqual(
    courses.map((chapter) => chapter.displayNumber),
    ["1.1-1.2", "1.3", "1.4", "1.5", "2.1", "2.2", "2.3", "2.4", "2.5", "3.1", "3.2", "3.3", "3.4", "4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "5.1", "5.2", "5.3", "6.1", "6.2", "6.3", "6.4", "习题", "复习"],
  );
  assert.deepEqual(
    homework.map((chapter) => chapterNumberLabel(chapter)),
    ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"],
  );
  assert.equal(homework.at(-1)?.slug, "homework-10");
  const exams = book.chapters.filter((chapter) => chapter.group === "exam");
  assert.equal(exams.length, 4);
  assert.ok(exams.some((chapter) => chapter.slug === "final-exam-a-2025-2026"));
  assert.equal(courses.at(-1)?.slug, "linear-algebra-review");
  assert.equal(courses.at(-2)?.slug, "exercise-slides");
  assert.equal(courses.at(-2)?.versions.zh?.title, "课件习题");
  assert.equal(chapterHeading(courses.at(-2)!, book.groups), "课程 习题");
  assert.equal(chapterHeading(courses[0], book.groups), "课程 1.1-1.2");
  assert.equal(chapterPagerLabel(homework[0], book.groups), "作业 01");
  assert.ok(book.chapters.every((chapter) => (chapter.versions.zh?.body.length ?? 0) > 0));
  assert.ok(book.chapters.every((chapter) => !/file:\/\/\//.test(chapter.versions.zh?.body ?? "")));
  const slugs = getAllBooks().flatMap((item) => item.chapters.map((chapter) => `${item.slug}/${chapter.slug}`));
  assert.equal(new Set(slugs).size, slugs.length, "chapter slugs stay unique");
});

test("discrete mathematics preserves the supplied chapter numbers and has no homework group", () => {
  const book = getAllBooks().find((item) => item.slug === "campus-discrete-mathematics");
  assert.ok(book);
  assert.equal(book.studyPeriod, "大一");
  assert.deepEqual(book.groups?.map((group) => group.id), ["course", "exam"]);
  const courses = book.chapters.filter((chapter) => chapter.group === "course");
  assert.deepEqual(courses.map((chapter) => chapter.number), [1, 2, 3, 4, 7, 8, 9, 10]);
  assert.deepEqual(courses.map(chapterNumberLabel), ["01", "02", "03", "04", "07", "08", "09", "复习"]);
  assert.ok(book.chapters.every((chapter) => chapter.versions.zh?.body));
  assert.deepEqual(book.chapters.filter(c => c.group === "exam").map(c => c.number), [11, 12, 13]);
});

test("exam directories include originals and indexed questions", () => {
  for (const [slug, count] of [["campus-basic-physics", 2], ["campus-cpp-programming", 2],
    ["campus-discrete-mathematics", 3], ["campus-linear-algebra-analytic-geometry", 4]] as const) {
    const book = getAllBooks().find(b => b.slug === slug)!;
    assert.equal(book.groups?.find(g => g.id === "exam")?.heading, "试卷目录");
    const exams = book.chapters.filter(c => c.group === "exam");
    assert.equal(exams.length, count, slug);
    for (const exam of exams) {
      assert.ok(exam.sources.length, exam.slug);
      assert.ok(exam.versions.zh?.questions?.length, exam.slug);
    }
  }
});
