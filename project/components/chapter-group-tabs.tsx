"use client";

import { useEffect, useLayoutEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import { supportsStudyBlocks } from "@/lib/study-blocks";
import type { Book, Chapter, ChapterGroup } from "@/content/types";
import { bookGroupStorageKey, bookGroupUrl, resolveBookGroupId } from "@/lib/crumbs";
import { ChapterList } from "./chapter-list";
import { UiText } from "./ui-text";

type Group = ChapterGroup & { chapters: Chapter[] };

// Layout effect on the client avoids a visible flash of the first tab before
// syncing with ?group=; the server build has no window and renders the default.
const useClientLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function readStoredGroup(bookSlug: string) {
  try {
    return window.sessionStorage.getItem(bookGroupStorageKey(bookSlug));
  } catch {
    return null;
  }
}

function writeStoredGroup(bookSlug: string, groupId: string) {
  try {
    window.sessionStorage.setItem(bookGroupStorageKey(bookSlug), groupId);
  } catch {
    // Storage may be unavailable; the URL parameter still selects the tab.
  }
}

export function ChapterGroupTabs({ book, groups, progress, summaries }: {
  book: Book;
  groups: Group[];
  progress: ReadonlyMap<string, number>;
  summaries: Record<string, ReactNode>;
}) {
  const [selection, setSelection] = useState({ book: book.slug, group: groups[0]?.id });
  const active = groups.find((group) => selection.book === book.slug && group.id === selection.group) ?? groups[0];

  useClientLayoutEffect(() => {
    const sync = () => {
      const groupId = resolveBookGroupId(groups, window.location.search, readStoredGroup(book.slug));
      if (!groupId) return;
      setSelection((current) =>
        current.book === book.slug && current.group === groupId ? current : { book: book.slug, group: groupId });
      writeStoredGroup(book.slug, groupId);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [book.slug, groups]);

  if (!active) return null;

  const choose = (index: number) => {
    const group = groups[index];
    if (!group) return;
    setSelection({ book: book.slug, group: group.id });
    writeStoredGroup(book.slug, group.id);
    try {
      window.history.replaceState(window.history.state, "", bookGroupUrl(window.location.href, group.id));
    } catch {
      // History updates may be blocked; the tab selection still switches.
    }
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next: number;
    if (event.key === "ArrowRight") next = (index + 1) % groups.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + groups.length) % groups.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = groups.length - 1;
    else return;
    event.preventDefault();
    choose(next);
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <>
      <div className="chapter-tabs"
        data-study-tabs={supportsStudyBlocks(book.slug) || undefined}
        style={supportsStudyBlocks(book.slug) ? { gridTemplateColumns: `repeat(${groups.length}, minmax(0, 1fr))` } : undefined}
        role="tablist" aria-label="课程目录 / Course contents">
        {supportsStudyBlocks(book.slug) && (
          <span aria-hidden="true" className="chapter-tabs__line" style={{
            width: `${100 / groups.length}%`, transform: `translateX(${groups.indexOf(active) * 100}%)`,
          }} />
        )}
        {groups.map((group, index) => (
          <button
            type="button"
            role="tab"
            key={group.id}
            id={`${book.slug}-tab-${group.id}`}
            aria-controls={`${book.slug}-panel-${group.id}`}
            aria-selected={active.id === group.id}
            tabIndex={active.id === group.id ? 0 : -1}
            className="chapter-tabs__button"
            onClick={() => choose(index)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            <UiText zh={group.heading} en={group.id === "course" ? "Course contents" : group.id === "homework" ? "Homework contents" : group.id === "exam" ? "Exams" : group.heading} />
          </button>
        ))}
      </div>
      {groups.map((group) => (
        <div
          key={group.id}
          role="tabpanel"
          id={`${book.slug}-panel-${group.id}`}
          aria-labelledby={`${book.slug}-tab-${group.id}`}
          hidden={active.id !== group.id}
          tabIndex={0}
        >
          <ChapterList book={book} chapters={group.chapters} progress={progress} summaries={summaries} />
        </div>
      ))}
    </>
  );
}