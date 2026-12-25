import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { CROPS } from "../../shared/crops";
import { CHECKED_CROPS, matchProblems, SYMPTOMS, symptomsFor, type Symptom } from "../../shared/problems";
import { useBackend } from "../backend";
import { ListenButton, Note, Page, useTask } from "../components";
import { shrinkPhoto } from "../lib/api";
import { useApp } from "../state";

export default function Doctor() {
  const { t, lang } = useApp();
  const [params, setParams] = useSearchParams();
  const wanted = params.get("crop") ?? "";
  const cropId = CROPS.some((c) => c.id === wanted) ? wanted : CHECKED_CROPS[0];
  const [seen, setSeen] = useState<Symptom[]>([]);
  const problems = matchProblems(cropId, seen);

  const toggle = (s: Symptom) =>
    setSeen((now) => (now.includes(s) ? now.filter((x) => x !== s) : [...now, s]));

  return (
    <Page title={t("doctorTitle")}>
      <label htmlFor="crop" className="mb-2 block font-bold">{t("crop")}</label>
      <select
        id="crop" className="field" value={cropId}
        onChange={(e) => {
          setSeen([]);
          setParams({ crop: e.target.value }, { replace: true });
        }}
      >
        {CROPS.map((c) => <option key={c.id} value={c.id}>{c.name[lang]}</option>)}
      </select>

      <PhotoCheck key={cropId} cropName={CROPS.find((c) => c.id === cropId)!.name.en} />

      <fieldset className="mt-8">
        <legend className="mb-2 text-xl font-bold">{t("whatSee")}</legend>
        <div className="grid gap-2">
          {symptomsFor(cropId).map((s) => (
            <label key={s} className="choice gap-3 py-2">
              <input type="checkbox" className="size-5 accent-leaf" checked={seen.includes(s)} onChange={() => toggle(s)} />
              {SYMPTOMS[s][lang]}
            </label>
          ))}
        </div>
      </fieldset>

      <section className="mt-8" aria-live="polite">
        <h2>{t("likely")}</h2>
        {problems.length === 0 && <p className="mt-1 text-soft">{t("pickSigns")}</p>}
        {problems.map((p) => (
          <article key={p.id} className="mt-4 rounded-md bg-sprout p-4">
            <h3 className="text-lg font-bold">{p.name[lang]}</h3>
            <p className="mt-1">{p.action[lang]}</p>
            <ListenButton text={`${p.name[lang]}. ${p.action[lang]}`} />
          </article>
        ))}
      </section>
      <Note tone="warn">{t("confirm")}</Note>
      <a className="button" href="tel:18001801551">{t("callNow")}</a>
    </Page>
  );
}

function PhotoCheck({ cropName }: { cropName: string }) {
  const { t, lang } = useApp();
  const { live } = useBackend();
  const { busy, error, run } = useTask();
  const [answer, setAnswer] = useState<string>();

  if (!live) return <Note>{t("photoSetup")}</Note>;

  function check(file?: File) {
    if (!file) return;
    setAnswer(undefined);
    run(async () => {
      const jpegBase64 = await shrinkPhoto(file).catch(() => {
        throw { data: "photoSize" };
      });
      setAnswer(await live!.diagnose({ lang, crop: cropName, jpegBase64 }));
    });
  }

  return (
    <section className="mt-6">
      <h2>{t("photoTitle")}</h2>
      <p className="mt-1 mb-3 text-soft">{t("photoHelp")}</p>
      {live.user ? (
        <label className={`button has-focus-visible:outline-3 ${busy ? "opacity-50" : "cursor-pointer"}`}>
          {t(busy ? "checkingPhoto" : "takePhoto")}
          <input
            type="file" accept="image/*" className="sr-only" disabled={busy}
            onChange={(e) => {
              check(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      ) : (
        <Link className="button" to="/account">{t("photoSignIn")}</Link>
      )}
      {error && <Note tone="error">{error}</Note>}
      {answer && (
        <div className="mt-4 rounded-md bg-sprout p-4" role="status">
          <p className="whitespace-pre-line">{answer}</p>
          <ListenButton text={answer} />
        </div>
      )}
    </section>
  );
}
