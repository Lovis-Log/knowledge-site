"use client";
import { RocketLoader } from "./rocket-loader";
import { navigateDocument } from "@/components/navigation-feedback";
import { Fragment, useEffect, useState, useRef, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api";
import { UiText } from "./ui-text";
import { CopyButton } from "./copy-button";
import { PageHeading } from "./page-heading";
import { AdminNav } from "./admin-nav";
import styles from "./admin-users.module.css";
type User = {
  id: string;
  username: string;
  email: string | null;
  viaInvite?: number | null; // 1 when the account was created with an invite code
  nickname: string;
  reason: string;
  role: string;
  status: string;
  created_at: number;
  version: number;
};
type Invite = {
  id: string;
  code: string | null;
  expires_at: number;
  max_uses: number;
  uses: number;
  revoked: number;
  created_at: number;
};
type Review = {
  id: string;
  action: string;
  note: string;
  admin_username: string;
  created_at: number;
};
const labels: Record<string, [string, string]> = {
  pending: ["待审核", "Pending"],
  approved: ["已通过", "Approved"],
  rejected: ["已拒绝", "Rejected"],
  disabled: ["已禁用", "Disabled"],
};
const actionLabels: Record<string, [string, string]> = {
  approve: ["通过申请", "Approved"],
  reject: ["拒绝申请", "Declined"],
  disable: ["禁用账号", "Disabled"],
  enable: ["重新启用", "Re-enabled"],
  note: ["添加备注", "Note added"],
  issue_reset: ["签发重置凭据", "Reset credential issued"],
};
// Keep the row mounted while its inline panel collapses.
const panelCloseDelay = 260;
function errorMessage(e: unknown) {
  return e instanceof Error ? e.message : "操作失败 / Request failed";
}
function date(seconds: number) {
  return new Date(seconds * 1000).toLocaleString();
}
function actionText(action: string) {
  const [zh, en] = actionLabels[action] ?? [action, action];
  return <UiText zh={zh} en={en} />;
}
export function AdminPage({ mode }: { mode: "users" | "invites" }) {
  const [users, setUsers] = useState<User[]>([]),
    [invites, setInvites] = useState<Invite[]>([]),
    [pending, setPending] = useState(0),
    [total, setTotal] = useState(0),
    [page, setPage] = useState(1);
  const [summary, setSummary] = useState<{ accountCount: number; statusCounts: Record<string, number> } | null>(null);
  const [selected, setSelected] = useState<User | null>(null),
    [logs, setLogs] = useState<Review[]>([]),
    [note, setNote] = useState(""),
    [secret, setSecret] = useState("");
  const [noteOpen, setNoteOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [loaded, setLoaded] = useState(false);
  const loadSequence = useRef(0),
    reviewSequence = useRef(0),
    selectedRef = useRef<User | null>(null),
    closeTimer = useRef<number | null>(null),
    restoreFocusId = useRef<string | null>(null),
    pageRef = useRef(1);
  function select(user: User | null) {
    selectedRef.current = user;
    setSelected(user);
  }
  function handleError(e: unknown) {
    if (e instanceof ApiError && e.status === 401) {
      navigateDocument(
        "/login/?next=" + encodeURIComponent(window.location.pathname),
        "replace",
      );
      return;
    }
    setError(errorMessage(e));
  }
  function clearCloseTimer() {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }
  function finishClose() {
    closeTimer.current = null;
    setClosing(false);
    setSelected(null);
  }
  function closeUser() {
    if (!selectedRef.current) return;
    clearCloseTimer();
    // Invalidate log replies immediately: the panel is logically closed even
    // while its closing transition is still running.
    selectedRef.current = null;
    reviewSequence.current++;
    setClosing(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) finishClose();
    else closeTimer.current = window.setTimeout(finishClose, panelCloseDelay);
  }
  function openUser(user: User) {
    clearCloseTimer();
    setClosing(false);
    restoreFocusId.current = null;
    select(user);
    setNoteOpen(false);
    setNote("");
    setLogs([]);
    setError("");
    void loadLogs(user.id).catch((e) => {
      if (selectedRef.current?.id === user.id) handleError(e);
    });
  }
  function toggleUser(user: User) {
    if (selectedRef.current?.id === user.id) closeUser();
    else openUser(user);
  }
  function toggleNote() {
    const next = !noteOpen;
    if (next && !note.trim()) {
      const saved = logs.find((log) => log.note.trim());
      if (saved) setNote(saved.note);
    }
    setNoteOpen(next);
  }
  async function load() {
    const sequence = ++loadSequence.current;
    if (mode === "users") {
      const result = await api<{
        users: User[];
        pendingCount: number;
        accountCount: number;
        statusCounts: Record<string, number>;
        total: number;
      }>(`/api/admin/users?page=${pageRef.current}`);
      if (sequence !== loadSequence.current) return;
      setUsers(result.users);
      setSummary({ accountCount: result.accountCount, statusCounts: result.statusCounts });
      setPending(result.pendingCount);
      setTotal(result.total);
    } else {
      const [result, counts] = await Promise.all([
        api<{ invites: Invite[]; total: number }>(
          `/api/admin/invites?page=${pageRef.current}`,
        ),
        api<{ pendingCount: number }>("/api/admin/users?status=pending"),
      ]);
      if (sequence !== loadSequence.current) return;
      setInvites(result.invites);
      setTotal(result.total);
      setPending(counts.pendingCount);
    }
    setLoaded(true);
  }
  useEffect(() => {
    let active = true;
    pageRef.current = page;
    restoreFocusId.current = null;
    clearCloseTimer();
    setClosing(false);
    setSecret("");
    setLoaded(false);
    setUsers([]);
    select(null);
    setLogs([]);
    setNote("");
    setNoteOpen(false);
    setError("");
    void load().catch((e) => {
      if (active) handleError(e);
    });
    return () => {
      active = false;
      loadSequence.current++;
      reviewSequence.current++;
      selectedRef.current = null;
      clearCloseTimer();
    };
  }, [mode, page]); // Every query is independently authorized by the backend.
  useEffect(() => {
    // Return keyboard focus to the row once its action has finished, because
    // the button that triggered the action was inside the collapsed region.
    if (busy || !restoreFocusId.current) return;
    const id = restoreFocusId.current;
    restoreFocusId.current = null;
    document.getElementById(`admin-user-toggle-${id}`)?.focus({ preventScroll: true });
  }, [busy]);
  async function loadLogs(userId: string) {
    const sequence = ++reviewSequence.current;
    const result = await api<{ logs: Review[] }>(
      `/api/admin/users/${userId}/reviews`,
    );
    // Ignore a reply that belongs to a panel the administrator already left.
    if (sequence !== reviewSequence.current || selectedRef.current?.id !== userId) return;
    setLogs(result.logs);
  }
  async function act(action: string) {
    const target = selectedRef.current;
    if (!target || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await api<{ version: number; status: string }>(
        `/api/admin/users/${target.id}`,
        "PATCH",
        {
          action,
          note: action === "note" ? note : "",
          version: target.version,
        },
      );
      // Apply the server-issued version only to the panel still on screen, so
      // a late response cannot overwrite a newly selected account.
      const current = selectedRef.current;
      if (current?.id === target.id) {
        if (action === "note") {
          select({ ...current, version: result.version, status: result.status });
          setNoteOpen(false);
          restoreFocusId.current = "note-" + target.id;
          // A failed history refresh must not hide a note that was saved, so
          // report it and continue with the list reload below.
          await loadLogs(target.id).catch((e) => handleError(e));
        } else {
          restoreFocusId.current = target.id;
          closeUser();
        }
        setNote("");
      }
      // Reload through the current page ref: an action that finishes after a
      // pagination change must not repaint the previous page.
      await load();
    } catch (e) {
      if (e instanceof ApiError && e.code === "STALE_REVIEW") {
        // The panel version is stale; close it and load the fresh list instead
        // of offering a retry that would repeat the rejected write.
        if (selectedRef.current?.id === target.id) {
          restoreFocusId.current = target.id;
          closeUser();
        }
        setNote("");
        await load().catch(() => undefined);
      }
      handleError(e);
    } finally {
      setBusy(false);
    }
  }
  function goToPage(next: number) {
    if (next === pageRef.current) return;
    pageRef.current = next;
    setPage(next);
  }
  async function createInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const result = await api<{ code: string }>("/api/admin/invites", "POST", {
        maxUses: Number(values.get("maxUses")),
        expiresAt: Math.floor(
          new Date(String(values.get("expiresAt"))).getTime() / 1000,
        ),
      });
      setSecret(result.code);
      await load();
    } catch (e) {
      handleError(e);
    } finally {
      setBusy(false);
    }
  }
  async function revoke(id: string) {
    setBusy(true);
    setError("");
    try {
      await api(`/api/admin/invites/${id}`, "PATCH", { action: "revoke" });
      await load();
    } catch (e) {
      handleError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="shell admin-shell">
      <header className="admin-heading">
        <div>
          <p className="eyebrow">
            LovisMind · <UiText zh="管理后台" en="Administration" />
          </p>
          <PageHeading
              kind="users"
              zh={mode === "users" ? "用户管理" : "邀请码"}
              en={mode === "users" ? "Users" : "Invites"}
          />
        </div>
        {mode === "invites" && <span className="badge">
          <UiText zh={`待审核 ${pending}`} en={`${pending} pending`} />
        </span>}
      </header>
      <AdminNav section={mode} />
      {mode === "users" && summary && (
        <div className="admin-account-counts" aria-live="polite">
          <span className="badge"><UiText zh={`账号总数 ${summary.accountCount}`} en={`Total accounts ${summary.accountCount}`} /></span>
          {Object.entries(labels).map(([state, [zh, en]]) => (
            <span className="badge" key={state}><UiText zh={`${zh} ${summary.statusCounts[state]}`} en={`${en} ${summary.statusCounts[state]}`} /></span>
          ))}
        </div>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {secret && (
        <section className="secret-result" role="status">
          <h2><UiText zh="邀请码已生成" en="Invite code created" /></h2>
          <p><UiText zh="可随时在下方列表中查看和复制。" en="You can view and copy this code from the list at any time." /></p>
          <input
            aria-label="邀请码 / Invite code"
            readOnly
            value={secret}
            onFocus={(e) => e.currentTarget.select()}
          />
          <div className="admin-actions">
            <CopyButton value={secret} />
            <button onClick={() => setSecret("")}>
              <UiText zh="关闭" en="Dismiss" />
            </button>
          </div>
        </section>
      )}
      {mode === "users" ? (
        <>
          {!loaded && !error && (
            <RocketLoader />
          )}
          <div className="admin-table-wrap" aria-busy={!loaded && !error}>
            <table className={`admin-table ${styles.users}`}>
              <thead>
                <tr>
                  <th>
                    <UiText zh="账号" en="Account" />
                  </th>
                  <th>
                    <UiText zh="邮箱" en="Email" />
                  </th>
                  <th>
                    <UiText zh="注册时间" en="Created" />
                  </th>
                  <th>
                    <UiText zh="操作" en="Actions" />
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const open = selected?.id === user.id;
                  const expanded = open && !closing;
                  const panelId = `admin-user-panel-${user.id}`;
                  return (
                    <Fragment key={user.id}>
                      <tr className={`${styles.summary} ${open ? styles.rowOpen : ""}`}>
                        <td>
                          <strong>{user.username}</strong>
                          {user.role === "admin" && (
                            <span className={styles.adminTag}>
                              <UiText zh="管理员" en="Administrator" />
                            </span>
                          )}
                        </td>
                        <td className={styles.emailCell}>
                          {user.email ? (
                            <bdi className={styles.email}>{user.email}</bdi>
                          ) : (
                            <span className={styles.unbound}>
                              <UiText zh="未绑定" en="Not linked" />
                            </span>
                          )}
                        </td>
                        <td>{date(user.created_at)}</td>
                        <td>
                          <button
                            id={`admin-user-toggle-${user.id}`}
                            type="button"
                            className={styles.toggle}
                            disabled={busy || !loaded}
                            aria-expanded={expanded}
                            aria-controls={open ? panelId : undefined}
                            onClick={() => toggleUser(user)}
                          >
                            <UiText
                              zh={expanded ? "收起" : "查看"}
                              en={expanded ? "Collapse" : "View"}
                            />
                            <svg
                              className={styles.chevron}
                              viewBox="0 0 12 12"
                              aria-hidden="true"
                              focusable="false"
                            >
                              <path
                                d="M4.5 2.5 8 6l-3.5 3.5"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </button>
                        </td>
                      </tr>
                      {open && selected && (
                        <tr>
                          <td colSpan={4} className={styles.detailCell}>
                            <UserDetails
                              key={selected.id}
                              id={panelId}
                              user={selected}
                              logs={logs}
                              note={note}
                              noteOpen={noteOpen}
                              busy={busy}
                              open={!closing}
                              onToggleNote={toggleNote}
                              onNoteChange={setNote}
                              onAct={(action) => void act(action)}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          {loaded && !users.length && (
            <p>
              <UiText zh="暂无账号。" en="No accounts yet." />
            </p>
          )}
          <div className="admin-actions">
            <button
              disabled={page <= 1 || busy}
              onClick={() => goToPage(page - 1)}
            >
              <UiText zh="上一页" en="Previous" />
            </button>
            <span>
              {page} / {Math.max(1, Math.ceil(total / 30))}
            </span>
            <button
              disabled={page * 30 >= total || busy}
              onClick={() => goToPage(page + 1)}
            >
              <UiText zh="下一页" en="Next" />
            </button>
          </div>
        </>
      ) : (
        <>
          <form className="invite-form auth-form" onSubmit={createInvite}>
            <h2>
              <UiText zh="创建邀请码" en="Create invite" />
            </h2>
            <label>
              <UiText zh="最大使用次数" en="Maximum uses" />
              <input
                name="maxUses"
                type="number"
                min={1}
                max={1000}
                defaultValue={1}
                required
              />
            </label>
            <label>
              <UiText zh="有效期至（本地时间）" en="Expires at (local time)" />
              <input name="expiresAt" type="datetime-local" required />
            </label>
            <button className="auth-button" disabled={busy}>
              <UiText zh="生成邀请码" en="Generate invite" />
            </button>
          </form>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th><UiText zh="邀请码" en="Invite code" /></th>
                  <th>
                    <UiText zh="已用 / 上限" en="Used / limit" />
                  </th>
                  <th>
                    <UiText zh="有效期" en="Expires" />
                  </th>
                  <th>
                    <UiText zh="操作" en="Action" />
                  </th>
                </tr>
              </thead>
              <tbody>
                {invites.map((invite) => (
                  <tr key={invite.id}>
                    <td>
                      <div className="invite-code">
                        {invite.code ? <><code>{invite.code}</code><CopyButton value={invite.code} /></> :
                          <span className="invite-code__legacy"><UiText zh="旧邀请码无法回显" en="Legacy code cannot be recovered" /></span>}
                      </div>
                      <small className="invite-code__id"><UiText zh="管理编号" en="Management ID" />：<span title={invite.id}>{invite.id.slice(0, 8)}</span></small>
                    </td>
                    <td>
                      {invite.uses} / {invite.max_uses}
                    </td>
                    <td>{date(invite.expires_at)}</td>
                    <td>
                      <div className="invite-state">
                        <small>{invite.revoked ? <UiText zh="已撤销" en="Revoked" /> :
                          invite.expires_at <= Date.now() / 1000 ? <UiText zh="已过期" en="Expired" /> :
                          invite.uses >= invite.max_uses ? <UiText zh="已用尽" en="Exhausted" /> : <UiText zh="有效" en="Active" />}</small>
                      {!invite.revoked && (
                        <button
                          disabled={busy}
                          onClick={() => void revoke(invite.id)}
                        >
                          <UiText zh="撤销" en="Revoke" />
                        </button>
                      )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="admin-actions">
            <button
              disabled={page <= 1 || busy}
              onClick={() => goToPage(page - 1)}
            >
              <UiText zh="上一页" en="Previous" />
            </button>
            <span>
              {page} / {Math.max(1, Math.ceil(total / 30))}
            </span>
            <button
              disabled={page * 30 >= total || busy}
              onClick={() => goToPage(page + 1)}
            >
              <UiText zh="下一页" en="Next" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
function UserDetails({
  id,
  user,
  logs,
  note,
  noteOpen,
  busy,
  open,
  onToggleNote,
  onNoteChange,
  onAct,
}: {
  id: string;
  user: User;
  logs: Review[];
  note: string;
  noteOpen: boolean;
  busy: boolean;
  open: boolean;
  onToggleNote: () => void;
  onNoteChange: (value: string) => void;
  onAct: (action: string) => void;
}) {
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    if (!open) {
      setRevealed(false);
      return;
    }
    // Wait for the closed state to paint before enabling the transition.
    const frame = requestAnimationFrame(() => setRevealed(true));
    return () => cancelAnimationFrame(frame);
  }, [open]);
  // The newest review log that carries a note is the account's saved note.
  const savedNote = logs.find((log) => log.note.trim())?.note ?? "";
  return (
    <div
      id={id}
      className={styles.reveal}
      data-open={open && revealed}
      inert={!open}
    >
      <div className={styles.revealInner}>
        <div className={`review-panel ${styles.panel}`}>
          <h2>
            {user.username}
            <span className={styles.statusBadge}>
              {labels[user.status] ? (
                <UiText zh={labels[user.status][0]} en={labels[user.status][1]} />
              ) : (
                user.status
              )}
            </span>
          </h2>
          {user.viaInvite === 1 ? (
            <p className={styles.origin}>
              <UiText zh="通过邀请码注册" en="Registered with an invite code" />
            </p>
          ) : user.reason.trim() ? (
            <>
              <h3><UiText zh="原申请理由" en="Original application reason" /></h3>
              <p className="review-reason">{user.reason}</p>
            </>
          ) : null}
          <section className={styles.section}>
            <h3><UiText zh="备注" en="Review note" /></h3>
            {savedNote ? (
              <p className="review-reason">{savedNote}</p>
            ) : (
              <p className={styles.muted}>
                <UiText zh="暂无备注" en="No saved note yet." />
              </p>
            )}
          </section>
          {user.role === "admin" ? (
            <p className={styles.protected}>
              <UiText
                zh="管理员账号受保护，不能在此修改。"
                en="Administrator accounts are protected and cannot be changed here."
              />
            </p>
          ) : (
            <div className={styles.actions}>
              <button
                disabled={busy}
                id={`admin-user-toggle-note-${user.id}`}
                aria-expanded={noteOpen}
                aria-controls={`admin-user-note-${user.id}`}
                onClick={onToggleNote}
              >
                <UiText
                  zh={noteOpen ? "收起编辑" : "编辑备注"}
                  en={noteOpen ? "Close note editor" : "Edit note"}
                />
              </button>
              {(user.status === "pending" || user.status === "rejected") && (
                <button disabled={busy} onClick={() => onAct("approve")}>
                  <UiText zh="通过申请" en="Approve" />
                </button>
              )}
              {user.status === "pending" && (
                <button disabled={busy} onClick={() => onAct("reject")}>
                  <UiText zh="拒绝申请" en="Decline" />
                </button>
              )}
              {user.status === "approved" && (
                <button disabled={busy} onClick={() => onAct("disable")}>
                  <UiText zh="禁用账号" en="Disable" />
                </button>
              )}
              {user.status === "disabled" && (
                <button disabled={busy} onClick={() => onAct("enable")}>
                  <UiText zh="重新启用" en="Enable" />
                </button>
              )}
            </div>
          )}
          {user.role !== "admin" && noteOpen && (
            <div id={`admin-user-note-${user.id}`} className="review-note-editor">
              <label>
                <UiText
                  zh="备注（仅管理员可见）"
                  en="Review note (administrators only)"
                />
                <textarea
                  disabled={busy}
                  rows={3}
                  maxLength={2000}
                  value={note}
                  onChange={(e) => onNoteChange(e.target.value)}
                />
              </label>
              <button
                disabled={busy || !note.trim()}
                onClick={() => onAct("note")}
              >
                <UiText zh="保存备注" en="Save note" />
              </button>
            </div>
          )}
          {logs.length > 0 && <details className={styles.history}>
            <summary><UiText zh="审核记录" en="Review history" /></summary>
              <ol className={styles.historyList}>
                {logs.map((log) => (
                  <li className={styles.historyItem} key={log.id}>
                    <div className={styles.historyMeta}>
                      <strong>{actionText(log.action)}</strong>
                      <span>
                        <UiText zh="操作人：" en="By: " />{log.admin_username}
                      </span>
                      <time dateTime={new Date(log.created_at * 1000).toISOString()}>
                        {date(log.created_at)}
                      </time>
                    </div>
                    {log.note.trim() && (
                      <p className={styles.historyNote}>{log.note}</p>
                    )}
                  </li>
                ))}
              </ol>
          </details>}
        </div>
      </div>
    </div>
  );
}