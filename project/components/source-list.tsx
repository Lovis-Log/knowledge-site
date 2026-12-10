import { UiText } from "@/components/ui-text";
import { uiLabel } from "@/lib/ui-language";
import type { Source } from "@/content/types";

export function SourceList({ sources }: { sources: readonly Source[] }) {
  if (!sources.length) return null;

  return (
    <section className="sources" {...uiLabel("来源")}>
      <h2 className="sources__heading" {...uiLabel("来源")}>
        <UiText zh="来源" />
      </h2>
      <ul className="sources__list">
        {sources.map((source) => (
          <li key={source.url} className="sources__item">
            <a href={source.url} target="_blank" rel="noreferrer noopener">
              {source.title}
            </a>
            {(source.author || source.publishedAt) && (
              <span className="sources__meta">
                {[source.author, source.publishedAt].filter(Boolean).join(" · ")}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
