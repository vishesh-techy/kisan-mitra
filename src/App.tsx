import { lazy, Suspense, useEffect } from "react";
import { HashRouter, Link, Navigate, NavLink, Route, Routes, useLocation } from "react-router";
import { LANGS, type Lang } from "../shared/lang";
import { useBackend } from "./backend";
import DemoBackend from "./backend/demo";
import { Page } from "./components";
import type { Key } from "./i18n";
import Account from "./pages/Account";
import Ask from "./pages/Ask";
import Community from "./pages/Community";
import Crops from "./pages/Crops";
import Doctor from "./pages/Doctor";
import Money from "./pages/Money";
import Prices from "./pages/Prices";
import Today from "./pages/Today";
import { AppProvider, useApp } from "./state";

// Without a Convex URL the app runs in demo mode and never loads Convex.
const Backend = import.meta.env.VITE_CONVEX_URL ? lazy(() => import("./backend/live")) : DemoBackend;
const Admin = lazy(() => import("./pages/Admin"));

const TABS: [string, Key][] = [
  ["/", "today"],
  ["/ask", "ask"],
  ["/crops", "crops"],
  ["/doctor", "doctor"],
  ["/more", "more"],
];
const MORE: [string, Key][] = [
  ["/prices", "prices"],
  ["/money", "money"],
  ["/community", "community"],
  ["/account", "account"],
];
const LANG_NAMES: Record<Lang, string> = { en: "English", hi: "हिन्दी", pa: "ਪੰਜਾਬੀ" };

export default function App() {
  return (
    <AppProvider>
      <Suspense fallback={<p className="p-4">Kisan Mitra</p>}>
        <Backend>
          {/* Hash URLs work on GitHub Pages without server rules. */}
          <HashRouter>
            <Shell />
          </HashRouter>
        </Backend>
      </Suspense>
    </AppProvider>
  );
}

function Shell() {
  const { t, lang, setLang, online } = useApp();
  const { live } = useBackend();
  const { pathname } = useLocation();
  const admin = live?.user?.role === "admin";
  useEffect(() => {
    // Newer browsers return a promise here, which React must not see as a cleanup.
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-dvh pb-24 md:pb-0">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-2">
          <Link to="/" className="flex shrink-0 items-center gap-2 text-xl font-bold">
            <img src="./icon.svg" alt="" className="size-8" />
            Kisan Mitra
          </Link>
          <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:p-0">
            <ul className="flex md:gap-6">
              {TABS.map(([to, key]) => (
                <li key={to} className="flex-1">
                  <NavLink to={to} end className={({ isActive }) => {
                    const active = isActive || (to === "/more" && [...MORE.map(([path]) => path), "/admin"].includes(pathname));
                    return `flex min-h-16 items-center justify-center border-t-4 px-1 text-center leading-tight md:min-h-11 md:border-t-0 md:border-b-4 md:whitespace-nowrap ${active ? "border-leaf font-bold text-leaf" : "border-transparent"}`;
                  }}>
                    {t(key)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <select aria-label={t("language")} className="ml-auto min-h-11 rounded-md border-2 border-line bg-white px-2"
            value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
            {LANGS.map((l) => <option key={l} value={l}>{LANG_NAMES[l]}</option>)}
          </select>
        </div>
      </header>
      {!online && <p role="status" className="bg-ink px-4 py-2 text-center text-white">{t("offline")}</p>}
      <main>
        <Routes>
          <Route path="/" element={<Today />} />
          <Route path="/ask" element={<Ask />} />
          <Route path="/crops" element={<Crops />} />
          <Route path="/doctor" element={<Doctor />} />
          <Route path="/prices" element={<Prices />} />
          <Route path="/money" element={<Money />} />
          <Route path="/community" element={<Community />} />
          <Route path="/account" element={<Account />} />
          {admin && <Route path="/admin" element={<Admin />} />}
          <Route path="/more" element={
            <Page title={t("more")}>
              <ul className="divide-y divide-line border-y border-line">
                {[...MORE, ...(admin ? [["/admin", "admin"] as [string, Key]] : [])].map(([to, key]) => (
                  <li key={to}>
                    <Link to={to} className="flex min-h-16 items-center text-xl font-bold text-leaf">{t(key)}</Link>
                  </li>
                ))}
              </ul>
            </Page>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
