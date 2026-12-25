import { ConvexAuthProvider, useAuthActions } from "@convex-dev/auth/react";
import { ConvexReactClient, useAction, useMutation, useQuery } from "convex/react";
import { useMemo, type ReactNode } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { BackendContext, type Backend } from ".";

const client = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL);
const PROVIDER = "email-code";

function Connect({ children }: { children: ReactNode }) {
  const { signIn, signOut } = useAuthActions();
  const user = useQuery(api.users.me) ?? null;
  const posts = useQuery(api.community.list);
  const addPost = useMutation(api.community.addPost);
  const addReply = useMutation(api.community.addReply);
  const report = useMutation(api.community.report);
  const setName = useMutation(api.users.setName);
  const deleteMe = useMutation(api.users.deleteMe);
  const ask = useAction(api.advisor.ask);
  const diagnose = useAction(api.advisor.diagnose);

  const backend = useMemo<Backend>(
    () => ({
      posts,
      addPost: async (text) => void (await addPost({ text })),
      addReply: async (postId, text) => void (await addReply({ postId: postId as Id<"posts">, text })),
      live: {
        user,
        requestCode: async (email) => void (await signIn(PROVIDER, { email })),
        verifyCode: async (email, code) => void (await signIn(PROVIDER, { email, code })),
        signOut,
        setName: async (name) => void (await setName({ name })),
        deleteMe: async () => {
          await deleteMe({});
          await signOut();
        },
        report: async (postId) => void (await report({ postId: postId as Id<"posts"> })),
        ask,
        diagnose,
      },
    }),
    [posts, user, addPost, addReply, report, setName, deleteMe, ask, diagnose, signIn, signOut],
  );
  return <BackendContext value={backend}>{children}</BackendContext>;
}

export default function LiveBackend({ children }: { children: ReactNode }) {
  return (
    <ConvexAuthProvider client={client}>
      <Connect>{children}</Connect>
    </ConvexAuthProvider>
  );
}
