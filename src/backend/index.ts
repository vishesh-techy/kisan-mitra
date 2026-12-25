import { createContext, useContext } from "react";
import type { Lang } from "../../shared/lang";

export type Role = "farmer" | "officer" | "admin";

export interface Entry {
  id: string;
  text: string;
  at: number;
  /** Null when the post was written on this device in demo mode. */
  author: { name: string; role: Role } | null;
}
export interface Post extends Entry {
  replies: Entry[];
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/** Everything that only exists once Convex is connected. */
export interface LiveFeatures {
  user: { name: string; role: Role } | null;
  requestCode: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<void>;
  signOut: () => Promise<void>;
  setName: (name: string) => Promise<void>;
  deleteMe: () => Promise<void>;
  report: (postId: string) => Promise<void>;
  ask: (args: { lang: Lang; context: string; messages: ChatMessage[] }) => Promise<string>;
  diagnose: (args: { lang: Lang; crop: string; jpegBase64: string }) => Promise<string>;
}

/** The pages use this and do not need to know whether Convex is connected. */
export interface Backend {
  posts: Post[] | undefined; // undefined while loading
  addPost: (text: string) => Promise<void>;
  addReply: (postId: string, text: string) => Promise<void>;
  live: LiveFeatures | null;
}

export const BackendContext = createContext<Backend | null>(null);
export const useBackend = () => useContext(BackendContext)!;
