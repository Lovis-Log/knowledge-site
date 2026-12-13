"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { api, ApiError } from "@/lib/api";
import { RocketLoader } from "./rocket-loader";
import { errorMessage, isAuthError, SessionRecovery } from "./session-recovery";
import { UiText } from "./ui-text";
import styles from "./submissions.module.css";
import ui from "./donation-records.module.css";

type Message = { author: string; sentAt: number; message: string; note: string; version: number };
type Letter = Message & { id: number };
type Donation = { id: number; donor: string; amountFen: number; createdAt: number } &
  ({ submissionId: null } | (Message & { submissionId: number }));
type Page<T> = { items: T[]; next: number | null };
const endpoint = "/api/admin/donations";
const yuan = new Intl.NumberFormat("zh-CN", { style: "currency", currency: "CNY" });
const date = (seconds: number) => new Date(seconds * 1000).toLocaleString();

function Disclosure({ id, open, toggle, label, children, disabled }: {
  id: string; open: boolean; toggle: () => void; label: ReactNode; children: ReactNode; disabled: boolean;
}) {
  return <div className={ui.row}>
    <button type="button" className={ui.trigger} aria-expanded={open} disabled={disabled}
      aria-controls={id} onClick={toggle}>
      {label}
      <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
        <path d="m5 8 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    </button>
    <div id={id} className={ui.panel} inert={!open}>
      <div><div className={ui.body}>{children}</div></div>
    </div>
  </div>;
}

export function DonationRecords() {
  const [ledger, setLedger] = useState<Page<Donation> | null>(null);
  const [inbox, setInbox] = useState<Page<Letter> | null>(null);
  const [pages, setPages] = useState<number[]>([]);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; authExpired: boolean } | null>(null);
  const [open, setOpen] = useState("");
  const [notice, setNotice] = useState(false);
  const requestId = useRef("");
  const saving = useRef(false);
  const before = pages.at(-1);

  function showError(caught: unknown) {
    setError({ message: errorMessage(caught), authExpired: isAuthError(caught) });
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      api<Page<Donation>>(endpoint + (before ? `?before=${before}` : "")),
      api<Page<Letter>>(endpoint + "?unlinked=1"),
    ]).then(([rows, messages]) => {
      if (active) { setLedger(rows); setInbox(messages); }
    }).catch((caught: unknown) => { if (active) showError(caught); });
    return () => { active = false; };
  }, [before, revision]);

  function reload() {
    setError(null);
    setRevision(value => value + 1);
  }

  async function run(work: () => Promise<void>, write = true) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError(null);
    setNotice(false);
    try {
      await work();
      if (write) {
        setNotice(true);
        reload();
      }
    } catch (caught) {
      showError(caught);
      if (caught instanceof ApiError && caught.status === 409) setRevision(value => value + 1);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const { donor, amount, letter } = Object.fromEntries(new FormData(form));
    void run(async () => {
      requestId.current ||= crypto.randomUUID();
      await api(endpoint, "POST", { donor, amount, submissionId: Number(letter) || null, requestId: requestId.current });
      requestId.current = "";
      form.reset();
      setOpen("");
      setPages([]);
    });
  }

  function disclosure(id: string) {
    return { id, disabled: busy, open: open === id, toggle() {
      setNotice(false);
      setOpen(current => current === id ? "" : id);
    } };
  }

  function moreLetters() {
    if (!inbox?.next) return null;
    return <button type="button" disabled={busy} onClick={() => void run(async () => {
      const more = await api<Page<Letter>>(endpoint + `?unlinked=1&before=${inbox.next}`);
      setInbox({ items: [...inbox.items, ...more.items], next: more.next });
    }, false)}><UiText zh="加载更早的捎信" en="Load older messages" /></button>;
  }

  function picker(required: boolean) {
    if (!inbox?.items.length) return required
      ? <span className={ui.muted}><UiText zh="暂无可关联的捎信" en="No messages to link" /></span> : null;
    return <>
      <label className={styles.field}>
        <span className={styles.label}>{required ? <UiText zh="关联捎信" en="Link message" />
          : <UiText zh="关联捎信（可选）" en="Link message (optional)" />}</span>
        <select name="letter" disabled={busy} defaultValue="" required={required}>
          <option value="">—</option>
          {inbox.items.map(letter => <option key={letter.id} value={letter.id}>
            {letter.author} · {date(letter.sentAt)} · {letter.message.slice(0, 60)}
          </option>)}
        </select>
      </label>
      {moreLetters()}
    </>;
  }

  function message(letter: Letter) {
    return <div className={ui.message}>
      <div><strong>{letter.author}</strong> · <span className={ui.muted}><UiText zh="捎信时间" en="Sent" /> {date(letter.sentAt)}</span></div>
      <p>{letter.message}</p>
      <form key={letter.version} className={ui.edit} onSubmit={event => {
        event.preventDefault();
        const note = new FormData(event.currentTarget).get("note");
        void run(async () => {
          await api("/api/admin/submissions", "POST", { action: "donation-note", id: letter.id, version: letter.version, note });
        });
      }}>
        <label className={styles.field}>
          <span className={styles.label}><UiText zh="备注（仅管理员可见）" en="Private admin note" /></span>
          <textarea name="note" defaultValue={letter.note} maxLength={300} rows={2} disabled={busy} />
        </label>
        <button type="submit" disabled={busy}><UiText zh="保存备注" en="Save note" /></button>
      </form>
    </div>;
  }

  function changeLink(row: Donation, submissionId: number | null) {
    void run(async () => {
      await api(endpoint, "PATCH", { id: row.id, previousId: row.submissionId, submissionId });
    });
  }

  return <section aria-labelledby="donation-records-title" className={ui.ledger}>
    <h2 id="donation-records-title"><UiText zh="打赏记录" en="Donation records" /></h2>
    {error && (error.authExpired ? <SessionRecovery error={error.message} onRetry={reload} /> :
      <p className={styles.error} role="alert">{error.message}{" "}
        <button type="button" onClick={reload}><UiText zh="刷新" en="Refresh" /></button>
      </p>)}
    {notice && !error && <p role="status" className={styles.notice}><UiText zh="已保存" en="Saved" /></p>}
    <Disclosure {...disclosure("add-donation")} label={<strong><UiText zh="添加打赏记录" en="Add donation" /></strong>}>
      <form className={ui.create} onSubmit={add} onChange={() => { requestId.current = ""; }}>
        <label className={styles.field}>
          <span className={styles.label}><UiText zh="打赏人" en="Donor" /></span>
          <input name="donor" required maxLength={100} disabled={busy} />
        </label>
        <label className={styles.field}>
          <span className={styles.label}><UiText zh="金额（人民币）" en="Amount (CNY)" /></span>
          <input name="amount" type="number" inputMode="decimal" min="0.01" max="9999999.99" step="0.01" required disabled={busy} />
        </label>
        {picker(false)}
        <button type="submit" disabled={busy || !ledger || error?.authExpired}>
          <UiText zh="保存记录" en="Save donation" />
        </button>
      </form>
    </Disclosure>
    {ledger && inbox ? <>
      {!ledger.items.length && <p className={styles.empty}><UiText zh="暂无打赏记录" en="No donations recorded" /></p>}
      {ledger.items.map(row => <Disclosure key={row.id} {...disclosure(`record-${row.id}`)} label={
        <span className={ui.summary}>
          <strong>{row.donor}</strong><b>{yuan.format(row.amountFen / 100)}</b>
          <span className={ui.muted}><UiText zh="记录时间" en="Recorded" /> {date(row.createdAt)}</span>
          {row.submissionId !== null && <span className={ui.badge}><UiText zh="有捎信" en="Message" /></span>}
        </span>}>
        {row.submissionId !== null ? <>
          {message({ ...row, id: row.submissionId })}
          <button type="button" disabled={busy} onClick={() => changeLink(row, null)}>
            <UiText zh="解除关联" en="Unlink message" />
          </button>
        </> : <form className={ui.edit} onSubmit={event => {
          event.preventDefault();
          changeLink(row, Number(new FormData(event.currentTarget).get("letter")));
        }}>
          {picker(true)}
          {inbox.items.length > 0 && <button type="submit" disabled={busy}><UiText zh="确认关联" en="Link message" /></button>}
        </form>}
      </Disclosure>)}
      {(before || ledger.next) && <div className={styles.pager}>
        <button type="button" disabled={busy || !before} onClick={() => { setOpen(""); setLedger(null); setPages(p => p.slice(0, -1)); }}>
          <UiText zh="上一页" en="Previous" /></button>
        <button type="button" disabled={busy || !ledger.next} onClick={() => { setOpen(""); setLedger(null); setPages(p => [...p, ledger.next!]); }}>
          <UiText zh="下一页" en="Next" /></button>
      </div>}
      {inbox.items.length > 0 && <>
        <h3><UiText zh="未关联的捎信" en="Unlinked messages" /></h3>
        {inbox.items.map(letter => <Disclosure key={letter.id} {...disclosure(`letter-${letter.id}`)} label={
          <span className={ui.preview}><strong>{letter.author}</strong><span>{letter.message}</span>
            <span className={ui.muted}>{date(letter.sentAt)}</span></span>}>
          {message(letter)}
        </Disclosure>)}
        {moreLetters()}
      </>}
    </> : !error && <div className={styles.loading}><RocketLoader compact /></div>}
  </section>;
}
