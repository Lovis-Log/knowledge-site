"use client";

import styles from "./landing.module.css";
import page from "./auth-screen.module.css";
import { AuthArt, AuthFlow, type AuthView } from "./auth-flow";

/** Standalone /login/ entry that keeps the landing dialog's exact form. */
export function AuthScreen({
  view = "login",
  next,
}: {
  view?: AuthView;
  next?: string;
}) {
  return (
    <section className={page.page}>
      <div className={`${styles.auth} ${page.card}`}>
        <AuthArt />
        <AuthFlow view={view} next={next} standalone />
      </div>
    </section>
  );
}
