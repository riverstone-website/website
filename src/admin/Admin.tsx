import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, Images, LayoutTemplate, LogOut, PanelTop, Users } from "lucide-react";
import type { Content } from "@/content/store";
import { CatalogEditor, MediaDialog, MediaLibrary, SiteEditor } from "./Editors";
import { errorMessage, request, RequestError, send, type Account, type Asset } from "./api";
import "./admin.css";

type Snapshot = { content: Content; revision: number; liveRevision: number; publishedAt: string | null };
type MediaSelection = { choose: (images: Asset[]) => void; multiple?: boolean };
const tabs = [
  { id: "site", name: "Site content", Icon: PanelTop },
  { id: "catalog", name: "Categories", Icon: LayoutTemplate },
  { id: "media", name: "Media library", Icon: Images },
  { id: "team", name: "Accounts", Icon: Users },
] as const;

function Login({ onLogin }: { onLogin: (user: Account) => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const { user } = await send<{ user: Account }>("/login", "POST", {
        username: fields.get("username"), password: fields.get("password"),
      });
      onLogin(user);
    } catch (error) { setError(errorMessage(error)); }
    finally { setBusy(false); }
  }

  return (
    <main className="admin-theme admin-login">
      <div className="admin-login-card">
        <a className="admin-brand" href="/">Riverstone<span>.</span></a>
        <h1>Studio admin</h1>
        <form className="admin-stack" onSubmit={signIn}>
          <label>Username<input name="username" autoComplete="username" autoCapitalize="none" required /></label>
          <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
          {error && <p className="admin-error" role="alert">{error}</p>}
          <button className="admin-button admin-primary" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        </form>
        <a className="admin-text-link" href="/">Back to website <ArrowUpRight size={15} aria-hidden="true" /></a>
      </div>
    </main>
  );
}

function Accounts({ user }: { user: Account }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetId, setResetId] = useState<number | null>(null);

  useEffect(() => {
    if (user.role === "owner") request<Account[]>("/users").then(setAccounts).catch(error => setError(errorMessage(error)));
  }, [user.role]);

  async function run(operation: () => Promise<unknown>, success: string, refresh = false) {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await operation();
      if (refresh) setAccounts(await request<Account[]>("/users"));
      setMessage(success);
      return true;
    } catch (error) { setError(errorMessage(error)); return false; }
    finally { setBusy(false); }
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    if (await run(() => send("/users", "POST", {
      username: fields.get("username"), password: fields.get("password"),
    }), "Admin account created.", true)) form.reset();
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const password = fields.get("password");
    if (password !== fields.get("confirm")) {
      setError("The new passwords do not match.");
      return;
    }
    if (await run(() => send("/password", "PUT", { current: fields.get("current"), password }), "Your password was changed.")) form.reset();
  }

  async function reset(event: FormEvent<HTMLFormElement>, id: number) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get("password");
    if (await run(() => send("/users/" + id, "PATCH", { password }), "Password reset. Any active sessions were signed out.", true)) setResetId(null);
  }

  return (
    <div className="admin-accounts">
      <h2>Accounts</h2>
      {message && <p className="admin-notice" role="status">{message}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      {user.role === "owner" && <>
        <section className="admin-card">
          <h3>Add an admin</h3>
          <p className="admin-muted">Admins can edit and publish the website. Share their initial password securely so they can sign in and change it.</p>
          <form className="admin-account-form" onSubmit={create} autoComplete="off">
            <label>Username<input name="username" minLength={3} maxLength={40} pattern={"[A-Za-z0-9][A-Za-z0-9._\\-]{2,39}"}
              autoCapitalize="none" required /></label>
            <label>Initial password<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={256} required /></label>
            <button type="submit" className="admin-button admin-primary" disabled={busy}>Create admin</button>
          </form>
        </section>
        <section className="admin-card">
          <h3>Existing accounts</h3>
          {accounts.map(account => (
            <div className="admin-account-row" key={account.id}>
              <div><strong>{account.username}</strong><p className="admin-muted">{account.role === "owner" ? "Owner" : account.active ? "Admin" : "Admin · Disabled"}</p></div>
              {account.role === "admin" && <div className="admin-bar">
                <button type="button" className="admin-button" disabled={busy} onClick={() => setResetId(resetId === account.id ? null : account.id)}>Reset password</button>
                <button type="button" className="admin-button" disabled={busy} onClick={() => run(
                  () => send("/users/" + account.id, "PATCH", { active: !account.active }),
                  account.active ? "Account disabled." : "Account enabled.", true,
                )}>{account.active ? "Disable access" : "Enable access"}</button>
              </div>}
              {resetId === account.id && <form className="admin-bar admin-reset" onSubmit={event => reset(event, account.id)}>
                <label>New password for {account.username}<input name="password" type="password" minLength={12} maxLength={256} autoComplete="new-password" required /></label>
                <button type="submit" className="admin-button" disabled={busy}>Save new password</button>
              </form>}
            </div>
          ))}
        </section>
      </>}
      <section className="admin-card">
        <h3>Change my password</h3>
        <form className="admin-account-form" onSubmit={changePassword}>
          <label>Current password<input name="current" type="password" autoComplete="current-password" required /></label>
          <label>New password<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={256} required /></label>
          <label>Confirm new password<input name="confirm" type="password" autoComplete="new-password" required /></label>
          <button type="submit" className="admin-button" disabled={busy}>Update password</button>
        </form>
      </section>
    </div>
  );
}

function Workspace({ user, onLogout }: { user: Account; onLogout: () => void }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [content, setContent] = useState<Content | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("site");
  const [selection, setSelection] = useState<MediaSelection | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [busy, setBusy] = useState(false);
  const dirty = content !== snapshot?.content && !!content;
  const unpublished = !!snapshot && snapshot.revision !== snapshot.liveRevision;

  async function load() {
    setError("");
    setConflict(false);
    const [next, media] = await Promise.all([request<Snapshot>("/content"), request<Asset[]>("/media")]);
    setSnapshot(next);
    setContent(next.content);
    setAssets(media);
  }

  useEffect(() => {
    load().catch(error => setError(errorMessage(error)));
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const onExit = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener("beforeunload", onExit);
    return () => window.removeEventListener("beforeunload", onExit);
  }, [dirty]);

  async function save(publish: boolean) {
    if (!snapshot || !content || busy) return;
    const submitted = content;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const next = await send<Snapshot>(publish ? "/publish" : "/draft", "PUT", { content: submitted, revision: snapshot.revision });
      setSnapshot(next);
      setContent(current => current === submitted ? next.content : current);
      setMessage(publish ? "Changes published." : "Draft saved.");
    } catch (error) {
      setError(errorMessage(error));
      if (error instanceof RequestError && error.status === 409) setConflict(true);
    } finally { setBusy(false); }
  }

  async function logout() {
    if (dirty && !window.confirm("Sign out and discard unsaved changes?")) return;
    try { await send("/logout", "POST"); onLogout(); }
    catch (error) { setError(errorMessage(error)); }
  }

  function edit(change: (current: Content) => Content) {
    setContent(current => current ? change(current) : current);
    setMessage("");
  }

  const pick = (choose: MediaSelection["choose"], multiple?: boolean) => setSelection({ choose, multiple });
  const onUpload = (uploads: Asset[]) => setAssets(current => [...uploads.slice().reverse(), ...current]);

  return (
    <div className="admin-theme admin-workspace">
      <header className="admin-header">
        <div className="admin-wrap admin-bar">
          <a className="admin-brand" href="/" target="_blank" rel="noreferrer">Riverstone<span>.</span></a>
          <h1>Studio admin</h1>
          <div className="admin-header-actions">
            <a className="admin-button" href="/" target="_blank" rel="noreferrer">Open website <ArrowUpRight size={16} aria-hidden="true" /></a>
            <button type="button" className="admin-button" onClick={logout} disabled={busy}><LogOut size={16} aria-hidden="true" /> Sign out</button>
          </div>
        </div>
      </header>
      <main className="admin-wrap">
        <div className="admin-toolbar">
          <nav className="admin-tabs" aria-label="Admin sections">
            {tabs.map(({ id, name, Icon }) => <button type="button" key={id} aria-pressed={id === tab} onClick={() => setTab(id)}>
              <Icon size={17} aria-hidden="true" /> {name}
            </button>)}
          </nav>
          <div className="admin-publish">
            <span className="admin-muted" role="status">{dirty ? "Unsaved changes" : unpublished ? "Draft saved" : snapshot?.publishedAt ? "Published" : ""}</span>
            <button type="button" className="admin-button" disabled={!dirty || busy || conflict} onClick={() => save(false)}>Save draft</button>
            <button type="button" className="admin-button admin-primary" disabled={(!dirty && !unpublished) || busy || conflict} onClick={() => save(true)}>Publish changes</button>
          </div>
        </div>
        {message && <p className="admin-notice" role="status">{message}</p>}
        {error && <div className="admin-error" role="alert">{error}
          {(conflict || !content) && <button type="button" className="admin-button" onClick={() => {
            if (dirty && !window.confirm("Reload the latest draft and discard unsaved changes?")) return;
            load().catch(error => setError(errorMessage(error)));
          }}>Reload draft</button>}
        </div>}
        {!content && !error && <p className="admin-muted">Loading site content…</p>}
        {content && tab === "site" && <SiteEditor content={content} edit={edit} pick={pick} />}
        {content && tab === "catalog" && <CatalogEditor content={content} edit={edit} pick={pick} />}
        {tab === "media" && <section className="admin-card"><h2>Media library</h2><MediaLibrary assets={assets} onUpload={onUpload} /></section>}
        {tab === "team" && <Accounts user={user} />}
      </main>
      <MediaDialog assets={assets} selection={selection} onUpload={onUpload} onClose={() => setSelection(null)} />
    </div>
  );
}

export default function Admin() {
  const [user, setUser] = useState<Account | null | undefined>(undefined);
  const [error, setError] = useState("");
  useEffect(() => {
    document.title = "Studio admin | Riverstone";
    request<{ user: Account | null }>("/session").then(result => setUser(result.user)).catch(error => setError(errorMessage(error)));
  }, []);

  if (error) return (
    <main className="admin-theme admin-login">
      <div className="admin-login-card">
        <h1>Studio admin</h1>
        <p className="admin-error" role="alert">{error}</p>
        <a className="admin-text-link" href="/">Back to website <ArrowUpRight size={15} aria-hidden="true" /></a>
      </div>
    </main>
  );
  if (user === undefined) return <main className="admin-theme admin-login"><p>Loading the admin portal…</p></main>;
  return user ? <Workspace user={user} onLogout={() => setUser(null)} /> : <Login onLogin={setUser} />;
}
