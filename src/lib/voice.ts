import type { Lang } from "../../shared/lang";

const TAG: Record<Lang, string> = { en: "en-IN", hi: "hi-IN", pa: "pa-IN" };

/** Read text aloud. Returns false when the device has no voice for the language. */
export function speak(text: string, lang: Lang): boolean {
  if (!("speechSynthesis" in window)) return false;
  const voices = speechSynthesis.getVoices();
  const voice =
    voices.find((v) => v.lang.replace("_", "-") === TAG[lang]) ??
    voices.find((v) => v.lang.startsWith(lang));
  // Some browsers list voices late; let them try unless we know there is none.
  if (voices.length > 0 && !voice) return false;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = TAG[lang];
  if (voice) utterance.voice = voice;
  utterance.rate = 0.95;
  speechSynthesis.speak(utterance);
  return true;
}

/** Listen for one sentence. Returns a function that stops listening. */
export function listen(
  lang: Lang,
  on: { text: (text: string) => void; end: () => void; error: () => void },
): () => void {
  const Recognition = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
  if (!Recognition) {
    on.error();
    on.end();
    return () => {};
  }
  const recognition = new Recognition();
  recognition.lang = TAG[lang];
  recognition.onresult = (event: any) => on.text(event.results[0][0].transcript);
  recognition.onerror = (event: any) => event.error !== "aborted" && on.error();
  recognition.onend = on.end;
  recognition.start();
  return () => recognition.abort();
}
