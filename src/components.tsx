import { useState, type ReactNode } from "react";
import { errorText } from "./i18n";
import { speak } from "./lib/voice";
import { useApp } from "./state";

export function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="mb-5">{title}</h1>
      {children}
    </div>
  );
}

const TONES = { info: "bg-sprout", warn: "bg-mustard/30", error: "bg-brick/10 text-brick" };

export function Note({ tone = "info", children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return (
    <p role={tone === "error" ? "alert" : undefined} className={`my-4 rounded-md px-4 py-3 ${TONES[tone]}`}>
      {children}
    </p>
  );
}

/** A set of radio buttons drawn as large, tappable choices. */
export function Choices<T extends string | number>(props: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="mb-5">
      <legend className="mb-2 font-bold">{props.label}</legend>
      <div className="flex flex-wrap gap-2">
        {props.options.map((option) => (
          <label key={option.value} className="choice">
            <input
              type="radio"
              className="sr-only"
              name={props.label}
              checked={option.value === props.value}
              onChange={() => props.onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function ListenButton({ text, className = "button-text" }: { text: string; className?: string }) {
  const { t, lang } = useApp();
  const [missing, setMissing] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setMissing(!speak(text, lang))}>
        {t("listen")}
      </button>
      {missing && <span role="status" className="ml-3">{t("noVoice")}</span>}
    </>
  );
}

/** Runs one async task at a time and turns failures into a readable message. */
export function useTask() {
  const { t } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  async function run(task: () => Promise<void>, message?: string): Promise<boolean> {
    if (busy) return false;
    setBusy(true);
    setError(undefined);
    try {
      await task();
      return true;
    } catch (e) {
      setError(message ?? errorText(t, e));
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run };
}
