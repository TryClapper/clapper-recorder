// Clapper Recorder's first page after install: pin it, sign in to Clapper, record. Each step ticks itself
// off as it happens (pinned to the toolbar, signed in, the panel opened from the toolbar on this page).
import React, { useEffect, useState } from "react";
import { onClapperAccount, clapperAccount, clapperAccountKnown } from "../Content/utils/clapperSession";

const mac = /Mac/i.test(navigator.platform || navigator.userAgent);
const asset = (p) => chrome.runtime.getURL(p);

const useShortcut = () => {
  const [keys, setKeys] = useState(mac ? "⌥⇧G" : "Alt+Shift+G");
  useEffect(() => {
    chrome.commands?.getAll?.((all) => {
      const c = (all || []).find((x) => x.name === "start-recording");
      if (c && c.shortcut) setKeys(c.shortcut);
    });
  }, []);
  return keys;
};

const usePinned = () => {
  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    if (!chrome.action?.getUserSettings) return undefined;
    const check = () => chrome.action.getUserSettings().then((s) => setPinned(Boolean(s?.isOnToolbar))).catch(() => {});
    check();
    const t = setInterval(check, 1500);
    return () => clearInterval(t);
  }, []);
  return pinned;
};

const useAccount = () => {
  const [account, setAccount] = useState(clapperAccountKnown() ? clapperAccount() : null);
  useEffect(() => onClapperAccount(setAccount), []);
  return account;
};

const Step = ({ n, done, active, title, children }) => (
  <li className={`step${done ? " done" : ""}${active ? " active" : ""}`}>
    <span className="step-mark" aria-hidden="true">
      {done ? (
        <svg width="14" height="14" viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      ) : (
        n
      )}
    </span>
    <div className="step-body">
      <h2>
        {title}
        {done ? <span className="sr"> (done)</span> : null}
      </h2>
      {children}
    </div>
  </li>
);

const Setup = () => {
  const pinned = usePinned();
  const account = useAccount();
  const keys = useShortcut();
  const [opened, setOpened] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // the recording panel works on this page too
  useEffect(() => {
    const script = document.createElement("script");
    script.src = asset("contentScript.bundle.js");
    script.async = true;
    document.body.appendChild(script);
    return () => script.remove();
  }, []);

  useEffect(() => {
    const on = (m) => {
      if (m?.type === "setup-complete") setOpened(true);
    };
    chrome.runtime.onMessage.addListener(on);
    return () => chrome.runtime.onMessage.removeListener(on);
  }, []);

  const signIn = () => {
    setBusy(true);
    setError("");
    chrome.runtime.sendMessage({ type: "clapper-sign-in" }, (r) => {
      if (chrome.runtime.lastError || !r?.ok) setError("Clapper didn't answer. Check your connection and try again.");
      setBusy(false);
    });
  };

  const signedIn = Boolean(account);
  const allDone = signedIn && (opened || pinned);

  return (
    <div className="page">
      <header className="top">
        <img src={asset("assets/icon-128.png")} alt="" width="28" height="28" />
        <span>Clapper Recorder</span>
      </header>
      <main className="main">
        <h1>{allDone ? "You're ready to record" : "Set up Clapper Recorder"}</h1>
        <p className="lead">
          Record your screen, camera and voice. Each recording saves to your Clapper workspace, ready to share with a
          link or turn into a polished video.
        </p>

        <ol className="steps">
          <Step n={1} done={pinned} active={!pinned} title="Pin it to your toolbar">
            <p>
              Click the puzzle piece{" "}
              <img className="inline-icon" src={asset("assets/helper/puzzle.svg")} alt="" /> at the top right of Chrome,
              then the pin next to Clapper Recorder.
            </p>
          </Step>
          <Step n={2} done={signedIn} active={pinned && !signedIn} title="Sign in to Clapper">
            {signedIn ? (
              <p>
                Signed in as <strong>{account.user?.email}</strong>, saving to <strong>{account.workspace?.name}</strong>.
              </p>
            ) : (
              <>
                <p>Your recordings save to your workspace. New to Clapper? The same button creates your account.</p>
                <button className="primary" onClick={signIn} disabled={busy} data-testid="setup-sign-in">
                  {busy ? "Opening Clapper…" : "Sign in to Clapper"}
                </button>
                {error ? <p className="error" role="alert">{error}</p> : null}
              </>
            )}
          </Step>
          <Step n={3} done={opened} active={signedIn && !opened} title="Record">
            <p>
              Click the Clapper icon in your toolbar, or press <kbd>{keys}</kbd>, on any tab. Chrome asks once for your
              camera and microphone: choose <strong>Allow while visiting the site</strong>.
            </p>
            <p className="muted">After you press Stop, the recording opens in Clapper with its share link.</p>
          </Step>
        </ol>
      </main>
      <footer className="foot">
        Built on <a href="https://github.com/alyssaxuu/screenity" target="_blank" rel="noreferrer">Screenity</a>{" "}
        (GPLv3).
      </footer>

      <style>{`
        @font-face { font-family: "Inter"; font-weight: 400; src: url("${asset("assets/fonts/inter-latin-400-normal.woff2")}") format("woff2"); }
        @font-face { font-family: "Inter"; font-weight: 500; src: url("${asset("assets/fonts/inter-latin-500-normal.woff2")}") format("woff2"); }
        @font-face { font-family: "Inter"; font-weight: 600; src: url("${asset("assets/fonts/inter-latin-600-normal.woff2")}") format("woff2"); }
        :root { --ink: #1d1f23; --ink-2: #5b616b; --ink-3: #868c96; --line: #e4e6ea; --paper: #f4f5f7; --accent: #f26b1d; --accent-ink: #c2550f; }
        * { box-sizing: border-box; }
        html, body { margin: 0; background: var(--paper); color: var(--ink); font-family: Inter, system-ui, sans-serif;
          -webkit-font-smoothing: antialiased; }
        .page { min-height: 100vh; display: flex; flex-direction: column; }
        .top { display: flex; align-items: center; gap: 10px; padding: 20px 28px; font-weight: 600; font-size: 15px; }
        .top img { border-radius: 7px; }
        .main { width: min(600px, calc(100vw - 32px)); margin: 6vh auto 40px; }
        h1 { font-size: 30px; line-height: 1.2; letter-spacing: -0.02em; font-weight: 600; margin: 0; }
        .lead { margin: 10px 0 0; font-size: 15px; line-height: 1.55; color: var(--ink-2); max-width: 52ch; }
        .steps { list-style: none; margin: 32px 0 0; padding: 0; background: #fff; border-radius: 16px;
          box-shadow: 0 0 0 1px var(--line), 0 12px 32px -20px rgba(17,24,39,.18); }
        .step { display: flex; gap: 16px; padding: 20px 22px; }
        .step + .step { border-top: 1px solid var(--line); }
        .step-mark { flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center;
          font-size: 13px; font-weight: 600; color: var(--ink-3); box-shadow: inset 0 0 0 1.5px #d3d6dc; transition: background .2s, color .2s; }
        .step.active .step-mark { color: var(--accent-ink); box-shadow: inset 0 0 0 1.5px var(--accent); }
        .step.done .step-mark { background: var(--accent); color: #fff; box-shadow: none; }
        .step-body { min-width: 0; flex: 1; padding-top: 3px; }
        .step h2 { margin: 0; font-size: 15px; font-weight: 600; }
        .step.done h2 { color: var(--ink-2); }
        .step p { margin: 6px 0 0; font-size: 13.5px; line-height: 1.55; color: var(--ink-2); }
        .step p.muted { color: var(--ink-3); }
        .step strong { color: var(--ink); font-weight: 500; }
        .inline-icon { width: 16px; height: 16px; vertical-align: -3px; padding: 2px; border-radius: 5px; background: var(--paper); }
        kbd { font: 500 12.5px Inter, system-ui, sans-serif; padding: 1px 6px; border-radius: 6px; background: var(--paper);
          box-shadow: inset 0 0 0 1px var(--line), 0 1px 0 var(--line); color: var(--ink); }
        button.primary { margin-top: 14px; height: 40px; padding: 0 18px; border-radius: 10px; border: 0; background: var(--accent);
          color: #fff; font: 600 14px Inter, system-ui, sans-serif; cursor: pointer; }
        button.primary:hover { background: #e05f14; }
        button.primary:disabled { opacity: .7; cursor: default; }
        button.primary:focus-visible { outline: 3px solid rgba(242,107,29,.35); outline-offset: 2px; }
        .error { color: #b42318 !important; }
        .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
        .foot { margin-top: auto; padding: 20px 28px; font-size: 12px; color: var(--ink-3); }
        .foot a { color: var(--ink-2); }
        @media (prefers-reduced-motion: reduce) { .step-mark { transition: none; } }
        @media (max-width: 520px) { h1 { font-size: 24px; } .step { padding: 16px; gap: 12px; } }
      `}</style>
    </div>
  );
};

export default Setup;
