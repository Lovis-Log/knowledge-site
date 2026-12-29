"use client";

import { useCallback, useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { api } from '@/lib/api';
import { UiText } from './ui-text';
import { ReaderLink as Link } from './navigation-feedback';
import { RocketLoader } from './rocket-loader';
import { isAuthError, SessionRecovery, toError } from './session-recovery';
import { SiteUptime } from './site-uptime';
import { PageEntry } from './page-entry';
import styles from './changelog.module.css';

export type Change = {
  date: string;
  version: string;
  features: { zh: string; en: string }[];
  content: { title: string; href?: string; kind: string }[];
};

let cachedUpdates: Change[] | null = null;
let updatesPromise: Promise<Change[]> | null = null;

export function clearUpdatesCache() {
  cachedUpdates = null;
  updatesPromise = null;
}

function fetchUpdates(): Promise<Change[]> {
  if (cachedUpdates) return Promise.resolve(cachedUpdates);
  if (!updatesPromise) {
    updatesPromise = api<{ entries: Change[] }>('/api/content/updates')
      .then((res) => {
        const list = res.entries;
        cachedUpdates = list;
        return list;
      })
      .catch((caught: unknown) => {
        updatesPromise = null;
        throw caught;
      });
  }
  return updatesPromise;
}

export function AboutTabs({ children, entries: initialEntries }: { children: ReactNode; entries?: Change[] }) {
  const [log, setLog] = useState(false);
  const [entries, setEntries] = useState<Change[] | null>(() => initialEntries ?? cachedUpdates);
  const [error, setError] = useState<Error | null>(null);
  const [authExpired, setAuthExpired] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const read = () => setLog(location.hash === '#updates');
    const reset = () => { clearUpdatesCache(); };
    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) clearUpdatesCache(); };
    read();
    window.addEventListener('hashchange', read);
    window.addEventListener('account:updated', reset);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      window.removeEventListener('hashchange', read);
      window.removeEventListener('account:updated', reset);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  const load = useCallback(() => {
    let active = true;
    setError(null);
    setAuthExpired(false);
    void fetchUpdates()
      .then((list) => {
        if (!active) return;
        setEntries(list);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setError(toError(caught));
        setAuthExpired(isAuthError(caught));
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!log || entries) return;
    return load();
  }, [log, entries, attempt, load]);

  function warm() {
    if (entries) return;
    void fetchUpdates().catch(() => { /* Handled if the tab is opened. */ });
  }

  function selectTab(event: MouseEvent<HTMLAnchorElement>, updates: boolean) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    const hash = event.currentTarget.hash;
    if (location.hash !== hash) history.pushState(history.state, "", hash);
    setLog(updates);
  }

  return <>
    <div className="about-tools">
      <nav className="feature-tabs" aria-label="关于 / About">
        <a href="#intro" onClick={(event) => selectTab(event, false)} aria-current={!log ? 'page' : undefined}><UiText zh="介绍" en="Introduction" /></a>
        <a
          href="#updates"
          onPointerEnter={warm}
          onFocus={warm}
          onClick={(event) => selectTab(event, true)}
          aria-current={log ? 'page' : undefined}
        >
          <UiText zh="更新日志" en="Updates" />
        </a>
      </nav>
      <SiteUptime />
    </div>
    {log ? (entries ? <PageEntry className={styles.log} stagger>
      <section id="updates">
        <header className={styles.heading}>
          <h2><UiText zh="更新日志" en="Release notes" /></h2>
          {entries[0] && <p><UiText zh="当前版本" en="Current version" /> <strong>v{entries[0].version}</strong></p>}
        </header>
        <ol className={styles.timeline}>
          {entries.map((entry, index) => <li className={styles.release} key={entry.version} data-entry-item>
            <div className={styles.meta}>
              <h3>v{entry.version}</h3>
              {index === 0 && <span className={styles.current}><UiText zh="当前版本" en="Current" /></span>}
              <time dateTime={entry.date}>{entry.date.replaceAll('-', '.')}</time>
            </div>
            <article className={styles.card}>
              {entry.features.length > 0 && <ul>{entry.features.map((feature, i) => <li key={i}><UiText {...feature} /></li>)}</ul>}
              {entry.content.length > 0 && <ul>{entry.content.map((item, i) => <li key={i}>
                <span className={styles.kind}>{item.kind}</span>{' '}
                {item.href ? <Link href={item.href}>{item.title}</Link> : item.title}
              </li>)}</ul>}
            </article>
          </li>)}
        </ol>
      </section>
    </PageEntry> : error ? (authExpired ? <SessionRecovery error={error.message} onRetry={() => setAttempt((v) => v + 1)} /> : (
      <p role="alert">
        {error.message}{' '}
        <button type="button" className="reader-action" onClick={() => setAttempt((v) => v + 1)}>
          <UiText zh="重试" en="Retry" />
        </button>
      </p>
    )) : <div style={{ padding: '40px 0' }}><RocketLoader compact /></div>) : <div id="intro">{children}</div>}
  </>;
}
