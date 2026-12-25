import { useState } from "react";
import { useBackend, type LiveFeatures } from "../backend";
import { Note, Page, useTask } from "../components";
import { useApp } from "../state";

export default function Account() {
  const { t, clearPhone } = useApp();
  const { live } = useBackend();
  const [asking, setAsking] = useState(false);

  return (
    <Page title={t("account")}>
      {!live && <p>{t("localAccount")}</p>}
      {live && (live.user ? <Profile live={live} user={live.user} /> : <SignIn live={live} />)}
      <div className="mt-8 border-t border-line pt-6">
        {asking ? (
          <div className="flex flex-wrap gap-3">
            <button className="button bg-brick" onClick={() => {
              clearPhone();
              location.reload(); // also empties posts held in memory
            }}>{t("clearPhone")}</button>
            <button className="button-plain" onClick={() => setAsking(false)}>{t("cancel")}</button>
          </div>
        ) : (
          <button className="button-plain" onClick={() => setAsking(true)}>{t("clearPhone")}</button>
        )}
      </div>
    </Page>
  );
}

function SignIn({ live }: { live: LiveFeatures }) {
  const { t } = useApp();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useTask();
  const address = email.trim().toLowerCase();

  return (
    <form
      className="grid max-w-sm gap-3"
      onSubmit={async (event) => {
        event.preventDefault();
        if (sent) await run(() => live.verifyCode(address, code.trim()), t("e_code"));
        else if (await run(() => live.requestCode(address))) setSent(true);
      }}
    >
      {sent ? (
        <>
          <label htmlFor="code" className="font-bold">{t("codeSent", { email: address })}</label>
          <input id="code" key="code" className="field text-2xl tracking-widest" inputMode="numeric" autoComplete="one-time-code"
            pattern="\s*[0-9]{8}\s*" required autoFocus value={code} onChange={(e) => setCode(e.target.value)} />
        </>
      ) : (
        <>
          <label htmlFor="email" className="font-bold">{t("email")}</label>
          <input id="email" key="email" className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </>
      )}
      <button className="button" disabled={busy}>{t(sent ? "signIn" : "sendCode")}</button>
      {sent && (
        <button type="button" className="button-text" onClick={() => {
          setSent(false);
          setCode("");
        }}>{t("otherEmail")}</button>
      )}
      {error && <Note tone="error">{error}</Note>}
    </form>
  );
}

function Profile({ live, user }: { live: LiveFeatures; user: NonNullable<LiveFeatures["user"]> }) {
  const { t } = useApp();
  const [name, setName] = useState(user.name);
  const [saved, setSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { busy, error, run } = useTask();

  return (
    <div className="grid max-w-sm gap-6">
      <form className="grid gap-3" onSubmit={async (event) => {
        event.preventDefault();
        setSaved(await run(() => live.setName(name)));
      }}>
        <label htmlFor="name" className="font-bold">{t("yourName")}</label>
        <input id="name" className="field" autoComplete="name" required minLength={2} maxLength={40} value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSaved(false);
          }} />
        <button className="button" disabled={busy}>{t("save")}</button>
        {saved && <p role="status">{t("saved")}</p>}
      </form>
      {error && <Note tone="error">{error}</Note>}
      <button className="button-plain" disabled={busy} onClick={() => run(live.signOut)}>{t("signOut")}</button>
      {deleting ? (
        <div className="grid gap-3">
          <p>{t("deleteWarn")}</p>
          <button className="button bg-brick" disabled={busy} onClick={() => run(live.deleteMe)}>{t("deleteYes")}</button>
          <button className="button-plain" onClick={() => setDeleting(false)}>{t("cancel")}</button>
        </div>
      ) : (
        <button className="button-text text-brick" onClick={() => setDeleting(true)}>{t("deleteAccount")}</button>
      )}
    </div>
  );
}
