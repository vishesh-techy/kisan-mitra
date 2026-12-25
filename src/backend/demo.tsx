import { useMemo, useState, type ReactNode } from "react";
import { load, save } from "../lib/storage";
import { BackendContext, type Backend, type Entry, type Post } from ".";

const entry = (text: string): Entry => ({
  id: crypto.randomUUID(),
  text: text.trim(),
  at: Date.now(),
  author: null,
});

/** Used when VITE_CONVEX_URL is not set: posts stay in this browser. */
export default function DemoBackend({ children }: { children: ReactNode }) {
  const [posts, setPosts] = useState<Post[]>(() => load("posts", []));

  const backend = useMemo<Backend>(() => {
    const update = (next: Post[]) => {
      setPosts(next);
      save("posts", next);
    };
    return {
      posts,
      addPost: async (text) => update([{ ...entry(text), replies: [] }, ...posts]),
      addReply: async (postId, text) =>
        update(posts.map((p) => (p.id === postId ? { ...p, replies: [...p.replies, entry(text)] } : p))),
      live: null,
    };
  }, [posts]);

  return <BackendContext value={backend}>{children}</BackendContext>;
}
