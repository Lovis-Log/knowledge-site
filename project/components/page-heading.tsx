import { UiText } from "./ui-text";

type DestinationKind = "about" | "submissions" | "guestbook" | "settings" | "favorites" | "annotations" | "users";

// Shared line icons for page titles and their navigation entries.
export function DestinationIcon({ kind }: { kind: DestinationKind }) {
  return <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {kind === "about" ? <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-9v.5" /></>
          : kind === "submissions" ? <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 6 9 7 9-7" /></>
          : kind === "settings" ? <><path d="M4 6h16M4 12h16M4 18h16" /><circle cx="8" cy="6" r="2" fill="var(--paper)" /><circle cx="16" cy="12" r="2" fill="var(--paper)" /><circle cx="10" cy="18" r="2" fill="var(--paper)" /></>
          : kind === "favorites" ? <path d="m12 2 3.1 6.38 7.04.99-5.1 4.94 1.23 7L12 18l-6.27 3.31 1.23-7-5.1-4.94 7.04-.99Z" />
          : kind === "annotations" ? <><path d="M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8" /><path d="m18 2 4 4-10 10-5 1 1-5Z" /></>
          : kind === "users" ? <><circle cx="9" cy="8" r="3" /><path d="M3 21v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 4v2" /></>
          : <><path d="M4 4h16v12H8l-4 4V4Z" /><path d="M8 8h8M8 12h6" /></>}
      </svg>;
}

export function PageHeading({ kind, zh, en }: { kind: DestinationKind; zh: string; en: string }) {
  return <h1 className="destination-title">
    <span className="destination-title__icon" aria-hidden="true">
      <DestinationIcon kind={kind} />
    </span>
    <UiText zh={zh} en={en} />
  </h1>;
}
