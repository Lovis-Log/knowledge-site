"use client";

import { notFound } from "next/navigation";
import { useContent } from "@/content/client";
import LibraryView from "@/components/library-view";

export default function CategoryView({ category }: { category: string }) {
  const { sections } = useContent();
  if (!sections.some((item) => item.slug === category)) notFound();
  return <LibraryView initialSection={category} />;
}
