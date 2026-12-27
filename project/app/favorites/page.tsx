import "katex/dist/katex.min.css";
import "@/app/campus-notes.css";
import { FavoritesView } from "@/components/favorites";
import { personalShelves } from "@/content/personal-shelves";

export default function Page() {
  return <FavoritesView shelves={personalShelves()} />;
}
