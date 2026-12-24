import "katex/dist/katex.min.css";
import { AnnotationsView } from "@/components/annotations";
import { personalShelves } from "@/content/personal-shelves";

export default function Page() {
  return <AnnotationsView shelves={personalShelves()} />;
}
