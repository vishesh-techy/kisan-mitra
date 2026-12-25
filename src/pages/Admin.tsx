import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { Note, Page, useTask } from "../components";
import { useApp } from "../state";

/** Only rendered for signed-in admins; the server checks again on every call. */
export default function Admin() {
  const { t } = useApp();
  const data = useQuery(api.admin.overview);
  const moderate = useMutation(api.admin.moderate);
  const setOfficer = useMutation(api.admin.setOfficer);
  const { busy, error, run } = useTask();
  const [email, setEmail] = useState("");
  const [saved, setSaved] = useState(false);

  if (!data) return <Page title={t("admin")}><p role="status">{t("loading")}</p></Page>;
  const count = (n: number) => (n >= 1000 ? "1000+" : n);
  const review = (id: string, hide: boolean) =>
    run(async () => void (await moderate({ postId: id as Id<"posts">, hide })));
  const role = async (officer: boolean) =>
    setSaved(await run(async () => void (await setOfficer({ email, officer }))));

  return (
    <Page title={t("admin")}>
      <dl className="grid grid-cols-2 gap-x-6 sm:grid-cols-4">
        {(["people", "posts", "questionsToday", "photosToday"] as const).map((key) => (
          <div key={key} className="border-t border-line py-3">
            <dt className="text-soft">{t(key)}</dt>
            <dd className="text-2xl font-bold tabular-nums">{count(data[key])}</dd>
          </div>
        ))}
      </dl>
      {error && <Note tone="error">{error}</Note>}

      <h2 className="mt-8">{t("reportedPosts")}</h2>
      {data.reported.length === 0 && <p className="text-soft">{t("noReports")}</p>}
      <ul className="divide-y divide-line">
        {data.reported.map((post) => (
          <li key={post.id} className="py-4">
            <p className="break-words whitespace-pre-line">{post.text}</p>
            <p className="text-soft">{t("reportsCount", { n: post.reports })}{post.hidden && `, ${t("hiddenNow")}`}</p>
            <div className="flex gap-5">
              {!post.hidden && <button className="button-text" disabled={busy} onClick={() => review(post.id, true)}>{t("hide")}</button>}
              <button className="button-text" disabled={busy} onClick={() => review(post.id, false)}>{t("keep")}</button>
            </div>
          </li>
        ))}
      </ul>

      <h2 className="mt-8 mb-2">{t("officer")}</h2>
      <input className="field max-w-sm" type="email" aria-label={t("email")} placeholder={t("email")} value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setSaved(false);
        }} />
      <div className="mt-3 flex flex-wrap gap-3">
        <button className="button" disabled={busy || !email} onClick={() => role(true)}>{t("makeOfficer")}</button>
        <button className="button-plain" disabled={busy || !email} onClick={() => role(false)}>{t("removeOfficer")}</button>
      </div>
      {saved && <p role="status" className="mt-2">{t("saved")}</p>}
    </Page>
  );
}
