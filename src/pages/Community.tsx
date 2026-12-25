import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { useBackend, type Entry, type Post } from "../backend";
import { Note, Page, useTask } from "../components";
import { useApp } from "../state";

export default function Community() {
  const { t } = useApp();
  const { posts, addPost, live } = useBackend();
  const canWrite = !live || Boolean(live.user);

  return (
    <Page title={t("communityTitle")}>
      <Note>{t(live ? "publicPosts" : "localPosts")}</Note>
      {canWrite ? (
        <Compose label={t("postHint")} action={t("post")} onSend={addPost} />
      ) : (
        <Link className="button" to="/account">{t("signInToPost")}</Link>
      )}
      <div className="mt-6">
        {!posts && <p role="status">{t("loading")}</p>}
        {posts?.length === 0 && <p className="text-soft">{t("noPosts")}</p>}
        <ul className="divide-y divide-line">
          {posts?.map((post) => <PostItem key={post.id} post={post} canWrite={canWrite} />)}
        </ul>
      </div>
    </Page>
  );
}

function PostItem({ post, canWrite }: { post: Post; canWrite: boolean }) {
  const { t } = useApp();
  const { addReply, live } = useBackend();
  const [replying, setReplying] = useState(false);
  const [reported, setReported] = useState(false);
  const { busy, error, run } = useTask();

  return (
    <li className="py-4">
      <EntryText entry={post} />
      {post.replies.length > 0 && (
        <ul className="mt-3 ml-3 grid gap-3 border-l-2 border-line pl-4">
          {post.replies.map((reply) => <li key={reply.id}><EntryText entry={reply} /></li>)}
        </ul>
      )}
      {canWrite && (
        <div className="flex gap-5">
          <button className="button-text" aria-expanded={replying} onClick={() => setReplying(!replying)}>{t("reply")}</button>
          {live && !reported && (
            <button className="button-text" disabled={busy}
              onClick={async () => setReported(await run(() => live.report(post.id)))}>
              {t("report")}
            </button>
          )}
          {reported && <span role="status" className="self-center text-soft">{t("reported")}</span>}
        </div>
      )}
      {error && <Note tone="error">{error}</Note>}
      {replying && (
        <Compose label={t("reply")} action={t("reply")}
          onSend={async (text) => {
            await addReply(post.id, text);
            setReplying(false);
          }} />
      )}
    </li>
  );
}

function EntryText({ entry }: { entry: Entry }) {
  const { t, lang } = useApp();
  const { author } = entry;
  return (
    <>
      <p className="text-soft">
        <strong className="text-ink">{author ? author.name || t("farmer") : t("you")}</strong>
        {author && author.role !== "farmer" && (
          <span className="ml-2 rounded-sm bg-mustard px-1.5 text-ink">{t(author.role)}</span>
        )}
        <time className="ml-2" dateTime={new Date(entry.at).toISOString()}>
          {new Date(entry.at).toLocaleDateString(`${lang}-IN`, { day: "numeric", month: "short" })}
        </time>
      </p>
      <p className="break-words whitespace-pre-line">{entry.text}</p>
    </>
  );
}

function Compose(props: { label: string; action: string; onSend: (text: string) => Promise<void> }) {
  const [text, setText] = useState("");
  const { busy, error, run } = useTask();
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (await run(() => props.onSend(text))) setText("");
  }
  return (
    <form onSubmit={submit} className="grid justify-items-start gap-2">
      <textarea className="field py-2" rows={3} required minLength={3} maxLength={1000}
        aria-label={props.label} placeholder={props.label} value={text} onChange={(e) => setText(e.target.value)} />
      <button className="button" disabled={busy || text.trim().length < 3}>{props.action}</button>
      {error && <Note tone="error">{error}</Note>}
    </form>
  );
}
