"use client";

import { useEffect, useState, useRef, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api';
import { UiText } from '@/components/ui-text';
import { AccountAvatar } from '@/components/account-avatar';
import { PageHeading } from '@/components/page-heading';
import { PasswordInput } from '@/components/password-input';
import { EmailCodeFields } from '@/components/email-code-fields';
import { RocketLoader } from '@/components/rocket-loader';
import { navigateDocument } from '@/components/navigation-feedback';
import { clearReadingRecentCache } from '@/lib/reading-state-client';

type Settings = { username: string; email?: string | null; role: string; features: { changePassword: boolean; deleteAccount: boolean } };
type Action = 'profile' | 'password' | 'delete';
type PanelMotion = 'forward' | 'back';
const panels = [
  { id: 'profile', zh: '修改用户名', en: 'Change username' },
  { id: 'password', zh: '修改密码', en: 'Change password' },
  { id: 'delete', zh: '注销账号', en: 'Delete account' },
] as const;

function panelOrder(action: Action) {
  return panels.findIndex(({ id }) => id === action);
}

function FreshPassword({ id }: { id: string }) {
  return <PasswordInput id={id} name="currentPassword" required maxLength={128} autoComplete="new-password" fresh />;
}

export function AccountSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState<Action | 'email' | 'signout' | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [panel, setPanel] = useState<Action | null>('profile');
  const [panelMotion, setPanelMotion] = useState<PanelMotion | null>(null);
  const [signOutError, setSignOutError] = useState('');
  const triggers = useRef<Partial<Record<Action, HTMLButtonElement | null>>>({});
  const signOutDialog = useRef<HTMLDialogElement>(null);
  const signOutButton = useRef<HTMLButtonElement>(null);
  const lock = useRef(false);
  useEffect(() => {
    let live = true;
    api<Settings>('/api/account/settings').then(value => {
      if (live) {
        setSettings(value);
        if (value.email === null) setPanel(null);
        setError('');
      }
    }).catch(caught => {
      if (!live) return;
      if (caught instanceof ApiError && caught.status === 401) {
        navigateDocument('/login/?next=%2Fsettings%2F', 'replace');
        return;
      }
      setError(caught.message);
    });
    return () => { live = false; };
  }, [attempt]);

  function closePanel(action: Action) {
    setPanel(null);
    setPanelMotion(null);
    setError('');
    triggers.current[action]?.focus();
  }

  async function signOut() {
    if (lock.current) return;
    lock.current = true;
    setBusy('signout');
    setSignOutError('');
    try {
      await api('/api/auth/logout', 'POST', {});
      clearReadingRecentCache();
      navigateDocument('/');
    } catch (caught) {
      setSignOutError(caught instanceof Error ? caught.message : '退出失败 / Unable to sign out');
      lock.current = false;
      setBusy(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>, action: Action) {
    event.preventDefault();
    if (lock.current) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setError(''); setNotice('');
    if (action === 'password' && values.password !== values.confirmPassword) {
      setError('两次密码不一致 / Passwords do not match'); return;
    }
    if (action === 'delete' && !window.confirm('永久删除账号与个人内容，无法撤销。若他人已回复你的留言，该留言会保留为不含原用户名和正文的占位，以维持对话。继续？ / Permanently delete your account and personal content? This cannot be undone. If others replied to one of your messages, it stays as an anonymized placeholder without your name or text so the thread remains readable.')) return;
    lock.current = true; setBusy(action);
    try {
      if (action === 'profile') {
        const { username } = await api<{ username: string }>('/api/account/profile', 'POST', values);
        setSettings(previous => previous && ({ ...previous, username }));
        closePanel('profile');
        window.dispatchEvent(new Event('account:updated'));
        setNotice('用户名已修改 / Username updated');
        return;
      }
      if (action === 'password') {
        const { challenge } = await api<{ challenge: string }>('/api/account/password/verify', 'POST', {
          currentPassword: values.currentPassword,
        });
        await api('/api/account/password', 'POST', {
          challenge, password: values.password, confirmPassword: values.confirmPassword,
        });
      } else {
        await api('/api/account/delete', 'POST', values);
        clearReadingRecentCache();
        try { localStorage.removeItem('shufang:progress'); localStorage.removeItem('shufang:last-read'); } catch { /* Storage may be unavailable. */ }
      }
      navigateDocument('/login/');
    } catch (caught) { setError((caught as Error).message); }
    finally { lock.current = false; setBusy(null); }
  }

  async function bindEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    lock.current = true;
    setBusy('email');
    setError('');
    try {
      await api('/api/account/email', 'POST', values);
      navigateDocument('/login/?email-linked=1');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '绑定失败 / Could not link email');
      lock.current = false;
      setBusy(null);
    }
  }

  return <section className="shell feature-page account-settings" data-bind-only={!settings || settings.email === null ? "" : undefined}>
    <PageHeading kind="settings" zh="账号设置" en="Account settings" />
    {error && <p role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}
    {!settings ? error ? <button type="button" onClick={() => { setError(''); setAttempt(value => value + 1); }}><UiText zh="重新加载" en="Retry" /></button> : <RocketLoader /> : <>
      <div className="account-settings__identity">
        <AccountAvatar username={settings.username} large />
        <div className="account-settings__identity-text">
          <strong>{settings.username}</strong>
          {settings.email && <span className="account-settings__identity-email">
            <span className="account-settings__visually-hidden"><UiText zh="登录邮箱" en="Sign-in email" /></span>
            <bdi>{settings.email}</bdi>
          </span>}
        </div>
        <button ref={signOutButton} type="button" className="account-settings__signout" aria-haspopup="dialog" aria-disabled={busy !== null} onClick={() => {
          if (lock.current) return;
          setSignOutError('');
          signOutDialog.current?.showModal();
        }}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M9 4H4v16h5M10 12h10m-4-4 4 4-4 4" /></svg>
          <UiText zh="退出登录" en="Sign out" />
        </button>
      </div>
      {settings.email !== null && <div className="account-settings__controls">
        {panels.map(({ id, zh, en }) => <button key={id} ref={node => { triggers.current[id] = node; }} type="button"
          id={`account-trigger-${id}`} aria-disabled={busy !== null} aria-expanded={panel === id} aria-controls={`account-panel-${id}`} onClick={() => {
            if (lock.current) return;
            setError('');
            setNotice('');
            if (panel === id) {
              setPanel(null);
              setPanelMotion(null);
              return;
            }
            // The incoming form enters from the side it sits on, so the panel
            // never appears to jump across the strip of section triggers.
            setPanelMotion(panel ? (panelOrder(id) > panelOrder(panel) ? 'forward' : 'back') : null);
            setPanel(id);
          }}><UiText zh={zh} en={en} /></button>)}
      </div>}
      {settings.email === null && <section className="account-settings__email account-settings__panel" aria-labelledby="link-email-heading">
        <h2 id="link-email-heading"><UiText zh="绑定邮箱" en="Link an email" /></h2>
        <p><UiText zh="登录系统已升级，需要绑定邮箱。绑定后请用邮箱和原密码重新登录，即可继续阅读。" en="We’ve upgraded sign-in. Link your email, then sign in again with that address and your existing password to keep reading." /></p>
        <form onSubmit={bindEmail} method="post">
          <fieldset disabled={busy !== null}>
            <EmailCodeFields purpose="bind" disabled={busy !== null} />
            <label htmlFor="link-email-password"><UiText zh="当前密码" en="Current password" /></label><FreshPassword id="link-email-password" />
            <div className="account-settings__actions"><button type="submit"><UiText zh={busy === 'email' ? '绑定中…' : '绑定并重新登录'} en={busy === 'email' ? 'Linking…' : 'Link email and sign in again'} /></button></div>
          </fieldset>
        </form>
      </section>}
      {settings.email !== null && panels.map(({ id }) => <div key={id} id={`account-panel-${id}`} className="account-settings__disclosure"
        role="region" aria-labelledby={`account-trigger-${id}`} hidden={panel !== id}
        data-panel-slide={panel === id && panelMotion ? panelMotion : undefined}>
        {panel === id && <div className="account-settings__panel">
          {id === 'profile' && <form onSubmit={event => void submit(event, 'profile')} autoComplete="off"><fieldset disabled={busy !== null}>
            <label><UiText zh="新用户名" en="New username" /><input name="username" autoComplete="off" required minLength={3} maxLength={32} pattern="[a-zA-Z0-9_]{3,32}" defaultValue={settings.username} /></label>
            <label htmlFor="rename-password"><UiText zh="当前密码" en="Current password" /></label><FreshPassword id="rename-password" />
            <div className="account-settings__actions"><button type="submit"><UiText zh={busy === 'profile' ? '保存中…' : '保存'} en={busy === 'profile' ? 'Saving…' : 'Save'} /></button><button type="button" onClick={() => closePanel('profile')}><UiText zh="取消" en="Cancel" /></button></div>
          </fieldset></form>}
          {id === 'password' && (settings.features.changePassword ? <form onSubmit={event => void submit(event, 'password')}><fieldset disabled={busy !== null}>
              <label htmlFor="change-password-current"><UiText zh="当前密码" en="Current password" /></label><FreshPassword id="change-password-current" />
              <label><UiText zh="新密码" en="New password" /><PasswordInput name="password" autoComplete="new-password" required minLength={6} maxLength={128} /></label>
              <label><UiText zh="确认新密码" en="Confirm new password" /><PasswordInput name="confirmPassword" autoComplete="new-password" required minLength={6} maxLength={128} /></label>
              <div className="account-settings__actions"><button type="submit"><UiText zh={busy === 'password' ? '保存中…' : '保存新密码'} en={busy === 'password' ? 'Saving…' : 'Save password'} /></button><button type="button" onClick={() => closePanel('password')}><UiText zh="取消" en="Cancel" /></button></div>
            </fieldset></form> : <p><UiText zh="修改密码暂时不可用，请稍后重试或联系管理员。" en="Password changes are temporarily unavailable. Try later or contact the administrator." /></p>)}
          {id === 'delete' && <div className="account-settings__danger">
            <p><UiText zh="账号及个人内容将被永久删除，无法撤销。若他人已回复你的留言，该留言会保留为不含原用户名和正文的占位，以维持对话。" en="Your account and personal content will be permanently deleted. This cannot be undone. If others replied to one of your messages, it stays as an anonymized placeholder without your name or text so the thread remains readable." /></p>
            {settings.role === 'admin' ? <p><UiText zh="管理员不能自助注销。" en="Administrators cannot delete themselves." /></p> : settings.features.deleteAccount ? <form onSubmit={event => void submit(event, 'delete')} autoComplete="off"><fieldset disabled={busy !== null}>
              <label htmlFor="delete-password"><UiText zh="输入密码确认注销" en="Enter password to delete account" /></label><FreshPassword id="delete-password" />
              <div className="account-settings__actions"><button type="submit"><UiText zh={busy === 'delete' ? '注销中…' : '确认永久注销'} en={busy === 'delete' ? 'Deleting…' : 'Confirm deletion'} /></button><button type="button" onClick={() => closePanel('delete')}><UiText zh="取消" en="Cancel" /></button></div>
            </fieldset></form> : <p><UiText zh="注销暂时不可用，请稍后重试或联系管理员。" en="Account deletion is temporarily unavailable. Try later or contact the administrator." /></p>}
          </div>}
        </div>}
      </div>)}
      <dialog data-modal-motion="" ref={signOutDialog} className="account-settings__signout-dialog" aria-labelledby="account-signout-title"
        onCancel={event => { if (lock.current) event.preventDefault(); }}
        onClose={() => signOutButton.current?.focus({ preventScroll: true })}>
        <h2 id="account-signout-title"><UiText zh="确定要退出登录吗？" en="Sign out of your account?" /></h2>
        {signOutError && <p role="alert">{signOutError}</p>}
        <div className="account-settings__actions">
          <button type="button" disabled={busy === 'signout'} onClick={() => signOutDialog.current?.close()}><UiText zh="取消" en="Cancel" /></button>
          <button type="button" disabled={busy === 'signout'} onClick={() => void signOut()}><UiText zh={busy === 'signout' ? '退出中…' : '退出登录'} en={busy === 'signout' ? 'Signing out…' : 'Sign out'} /></button>
        </div>
      </dialog>
    </>}
  </section>;
}
