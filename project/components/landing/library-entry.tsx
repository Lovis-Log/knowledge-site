import type { ComponentProps } from "react";
import { ReaderLink } from "../navigation-feedback";

export function restoreAuthFocus(trigger: HTMLElement) {
  const target = trigger.isConnected ? trigger : document.getElementById("landing-account-entry");
  target?.focus({ preventScroll: true });
}

export function LandingLibraryLink({ signedIn = false, onOpen, href = "/library/", ...props }: Omit<
  ComponentProps<typeof ReaderLink>, "href" | "prefetch" | "onNavigate" | "onClick"
> & {
  signedIn?: boolean;
  onOpen: (href: string, trigger: HTMLAnchorElement) => void;
  href?: string;
}) {
  return <ReaderLink {...props} href={href} prefetch={signedIn ? undefined : false} onClick={(event) => {
    const link = event.currentTarget;
    if (signedIn || event.defaultPrevented || event.button !== 0 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        (link.target && link.target.toLowerCase() !== "_self") || link.hasAttribute("download")) return;
    event.preventDefault();
    onOpen(href, link);
  }} />;
}
