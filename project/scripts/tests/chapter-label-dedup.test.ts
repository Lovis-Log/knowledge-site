import assert from "node:assert/strict";
import { test } from "node:test";
import { isRedundantChapterNumber } from "../../lib/chapter-label-dedup";

test("suppresses chapter numbers that clearly duplicate the title", () => {
  assert.equal(isRedundantChapterNumber("12", ["第 12 次作业", "Homework 12"]), true);
  assert.equal(isRedundantChapterNumber("12", ["第12次作业"]), true);
  assert.equal(isRedundantChapterNumber("2020级B", ["B卷（2020级）"]), true);
  assert.equal(isRedundantChapterNumber("12", ["课时十二", "Lesson 12"]), true);
  assert.equal(isRedundantChapterNumber("2019-2020", ["2019-2020 学年", "2019-2020 Academic Year"]), true);
  assert.equal(isRedundantChapterNumber("2020 级 B", ["2020 级 B", "Grade 2020 B"]), true);
  assert.equal(isRedundantChapterNumber("2020 级 B", ["B 卷（2020 级）"]), true);
  assert.equal(isRedundantChapterNumber("复习", ["期末复习", "Final review"]), true);
  assert.equal(isRedundantChapterNumber("Final review", ["期末复习", "Final review"]), true);
  assert.equal(isRedundantChapterNumber("03", ["作业 3", "Homework 3"]), true);
});

test("keeps meaningful chapter numbers that add information", () => {
  assert.equal(isRedundantChapterNumber("01", ["向量空间", "Vector spaces"]), false);
  assert.equal(isRedundantChapterNumber("12", ["积分技巧", "Integration techniques"]), false);
  assert.equal(isRedundantChapterNumber("2019-2020", ["秋季学期", "Autumn term"]), false);
  assert.equal(isRedundantChapterNumber("Review", ["期末复习", "Final review"]), true);
  assert.equal(isRedundantChapterNumber("Unit", ["期末复习", "Final review"]), false);
  assert.equal(isRedundantChapterNumber("", ["向量空间"]), false);
  assert.equal(isRedundantChapterNumber("12", []), false);
});
