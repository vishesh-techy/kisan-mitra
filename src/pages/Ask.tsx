import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { farmAlerts } from "../../shared/weather";
import { useBackend } from "../backend";
import { ListenButton, Note, Page } from "../components";
import { errorText, translator, type Key } from "../i18n";
import { basicAnswer, type Answer } from "../lib/answer";
import { fetchPrices, type PriceFile } from "../lib/api";
import { listen } from "../lib/voice";
import { useApp } from "../state";

interface Turn {
  question: string;
  answer?: Answer;
  /** Why a basic answer was given instead of an AI one. */
  note?: string;
}

const EXAMPLES: Key[] = ["eg1", "eg2", "eg3", "eg4"];
const inEnglish = translator("en");

export default function Ask() {
  const { t, lang, place, saved, online } = useApp();
  const { live } = useBackend();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [stop, setStop] = useState<() => void>();
  const [micFailed, setMicFailed] = useState(false);
  const [prices, setPrices] = useState<PriceFile>();
  const end = useRef<HTMLDivElement>(null);

  const useAi = Boolean(live?.user && online);
  const waiting = turns.length > 0 && !turns.at(-1)!.answer;

  useEffect(() => void fetchPrices().then(setPrices, () => {}), []);
  useEffect(() => {
    if (turns.length) end.current?.scrollIntoView({ block: "end" });
  }, [turns]);
  useEffect(() => () => stop?.(), [stop]);

  async function send(raw: string) {
    const question = raw.trim();
    if (!question || waiting) return;
    setDraft("");
    setTurns((now) => [...now, { question }]);
    const finish = (rest: Partial<Turn>) =>
      setTurns((now) => [...now.slice(0, -1), { question, ...rest }]);

    const basic = () => {
      const answer = basicAnswer(question, { t, lang, forecast: saved?.forecast, prices: prices?.rows ?? [] });
      if (answer.link?.to === "/prices" && prices?.sample) answer.text += ` ${t("samplePrices")}`;
      return answer;
    };
    if (!useAi) return finish({ answer: basic() });

    try {
      const history = turns.slice(-4).flatMap((turn) => [
        { role: "user" as const, content: turn.question },
        { role: "assistant" as const, content: turn.answer!.text },
      ]);
      const text = await live!.ask({
        lang,
        context: [
          place?.name && `Place: ${place.name}.`,
          saved && farmAlerts(saved.forecast)
            .map((a) => `${inEnglish(a.code)}: ${inEnglish(`${a.code}Do`, { n: a.value })}`)
            .join(" "),
        ].filter(Boolean).join(" "),
        messages: [...history, { role: "user", content: question }],
      });
      finish({ answer: { text } });
    } catch (error) {
      finish({ answer: basic(), note: errorText(t, error) });
    }
  }

  function toggleMic() {
    if (stop) return stop();
    setMicFailed(false);
    const cancel = listen(lang, {
      text: send,
      error: () => setMicFailed(true),
      end: () => setStop(undefined),
    });
    setStop(() => cancel);
  }

  return (
    <Page title={t("askTitle")}>
      <p className="text-soft">{t(useAi ? "aiMode" : "basicMode")}</p>

      {turns.length === 0 && (
        <ul className="mt-5 grid gap-2">
          {EXAMPLES.map((key) => (
            <li key={key}>
              <button className="min-h-12 w-full rounded-md bg-sprout px-4 py-3 text-left" onClick={() => send(t(key))}>
                {t(key)}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5 grid gap-5" aria-live="polite">
        {turns.map((turn, i) => (
          <div key={i}>
            <p className="ml-auto w-fit max-w-[85%] rounded-md bg-leaf px-4 py-2 text-white">{turn.question}</p>
            {turn.answer ? (
              <div className="mt-3 max-w-[92%]">
                {turn.note && <p className="mb-1 text-soft">{turn.note} {t("basicMode")}</p>}
                <p className="whitespace-pre-line">{turn.answer.text}</p>
                <div className="flex flex-wrap items-center gap-x-5">
                  <ListenButton text={turn.answer.text} />
                  {turn.answer.link && (
                    <Link className="button-text inline-flex items-center" to={turn.answer.link.to}>
                      {t("open", { page: t(turn.answer.link.label) })}
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-3 text-soft">{t("thinking")}</p>
            )}
          </div>
        ))}
      </div>

      {micFailed && <Note tone="error">{t("noMic")}</Note>}
      <form
        className="sticky bottom-20 mt-6 flex gap-2 bg-white py-3 md:bottom-0"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <button type="button" aria-pressed={Boolean(stop)} disabled={waiting} onClick={toggleMic}
          className="min-h-12 shrink-0 rounded-md bg-mustard px-4 font-bold disabled:opacity-50">
          {t(stop ? "listening" : "speak")}
        </button>
        <input className="field" aria-label={t("askHint")} placeholder={t("askHint")} maxLength={1000}
          value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button className="button shrink-0" disabled={waiting || !draft.trim()}>{t("send")}</button>
      </form>
      <div ref={end} className="scroll-mb-24" />
    </Page>
  );
}
