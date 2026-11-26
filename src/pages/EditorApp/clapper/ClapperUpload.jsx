// After Stop: once the editor has the finished recording, save it to Clapper and open its page there.
// Shown over the editor while it uploads; if it fails, Try again, or keep the recording here (the editor's
// own Download still works). One upload per take: a reload of this tab doesn't send it twice.
import React, { useContext, useEffect, useRef, useState } from "react";
import { ContentStateContext } from "../context/ContentState";
import { isSignedIn, uploadToClapper } from "./upload";

const DONE_KEY = "clapper-upload-done";

// for the end-to-end check (an extension page: websites can't reach it)
window.__clapperUpload = uploadToClapper;

const css = `
@font-face { font-family: "Inter"; font-weight: 400; src: url("/assets/fonts/inter-latin-400-normal.woff2") format("woff2"); }
@font-face { font-family: "Inter"; font-weight: 600; src: url("/assets/fonts/inter-latin-600-normal.woff2") format("woff2"); }
.clapper-upload { position: fixed; inset: 0; z-index: 2147483000; display: grid; place-items: center;
  background: rgba(244, 245, 247, .92); backdrop-filter: blur(6px); font-family: Inter, system-ui, sans-serif; }
.clapper-upload-card { width: min(420px, calc(100vw - 32px)); background: #fff; border-radius: 16px;
  box-shadow: 0 24px 64px -16px rgba(17,24,39,.25), 0 0 0 1px #e4e6ea; padding: 28px; color: #1d1f23; }
.clapper-upload-card h1 { margin: 0; font-size: 19px; font-weight: 600; letter-spacing: -.01em; }
.clapper-upload-card p { margin: 8px 0 0; font-size: 13.5px; line-height: 1.5; color: #5b616b; }
.clapper-upload-bar { margin-top: 20px; height: 6px; border-radius: 99px; background: #eef0f2; overflow: hidden; }
.clapper-upload-bar > div { height: 100%; background: #f26b1d; border-radius: 99px; transition: width .3s ease; }
.clapper-upload-meta { margin-top: 8px; font-size: 12px; color: #868c96; display: flex; justify-content: space-between; }
.clapper-upload-actions { margin-top: 22px; display: flex; gap: 8px; }
.clapper-upload-actions button { flex: 1; height: 38px; border-radius: 10px; font: 600 13.5px Inter, system-ui, sans-serif;
  cursor: pointer; border: 1px solid #d3d6dc; background: #fff; color: #1d1f23; }
.clapper-upload-actions button.primary { background: #f26b1d; border-color: #f26b1d; color: #fff; }
.clapper-upload-actions button:focus-visible { outline: 3px solid rgba(242,107,29,.35); outline-offset: 1px; }
`;

const mb = (n) => `${(n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`;

const ClapperUpload = () => {
  const [contentState] = useContext(ContentStateContext);
  const [stage, setStage] = useState("idle"); // idle | uploading | failed | done | dismissed
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const started = useRef(false);
  const signal = useRef({ stopped: false });

  const blob =
    contentState.originalBlob || contentState.rawBlob || contentState.blob || contentState.webm;
  const postStop = new URLSearchParams(window.location.search).get("mode") === "postStop";

  const go = async () => {
    if (!blob) return;
    setStage("uploading");
    setError("");
    setProgress(0);
    signal.current = { stopped: false };
    try {
      const { clapperRecordingTitle: title = "" } = await chrome.storage.local.get(
        "clapperRecordingTitle",
      );
      const done = await uploadToClapper(blob, {
        title,
        onProgress: setProgress,
        signal: signal.current,
      });
      try {
        sessionStorage.setItem(DONE_KEY, done.projectId);
      } catch {}
      // It's in Clapper now, so the next recording mustn't warn that this one isn't saved.
      try {
        await chrome.runtime.sendMessage({ type: "recording-saved" });
      } catch {}
      setStage("done");
      window.location.href = done.page;
    } catch (e) {
      if (e.message === "stopped") return;
      setError(
        e.message === "signed-out"
          ? "You're signed out of Clapper. Sign in from the Clapper Recorder panel, then try again."
          : e.message === "Failed to fetch" || e.message === "no-token"
          ? "Clapper couldn't be reached. Check your connection and try again."
          : e.message,
      );
      setStage("failed");
    }
  };

  useEffect(() => {
    if (started.current || !postStop || !contentState.ready || !blob) return;
    started.current = true;
    let already = null;
    try {
      already = sessionStorage.getItem(DONE_KEY);
    } catch {}
    if (already) return;
    isSignedIn().then((yes) => yes && go());
  }, [contentState.ready, blob]);

  useEffect(() => () => (signal.current.stopped = true), []);

  if (stage === "idle" || stage === "dismissed") return null;
  const pct = Math.round(progress * 100);
  return (
    <div className="clapper-upload" role="dialog" aria-live="polite" data-testid="clapper-upload" data-stage={stage}>
      <style>{css}</style>
      <div className="clapper-upload-card">
        {stage === "failed" ? (
          <>
            <h1>Your recording wasn't saved to Clapper</h1>
            <p>{error}</p>
            <p>The recording is still here, so nothing is lost.</p>
            <div className="clapper-upload-actions">
              <button className="primary" onClick={go} data-testid="clapper-upload-retry">
                Try again
              </button>
              <button onClick={() => setStage("dismissed")}>Keep it here</button>
            </div>
          </>
        ) : (
          <>
            <h1>{stage === "done" ? "Saved. Opening it in Clapper…" : "Saving to Clapper"}</h1>
            <p>
              {stage === "done"
                ? "Your recording is in your workspace."
                : "Keep this tab open. Your recording opens in Clapper when it's saved."}
            </p>
            <div className="clapper-upload-bar" aria-label="Upload progress">
              <div style={{ width: `${stage === "done" ? 100 : Math.max(2, pct)}%` }} />
            </div>
            <div className="clapper-upload-meta">
              <span>{blob ? `${mb(blob.size * progress)} of ${mb(blob.size)}` : ""}</span>
              <span>{stage === "done" ? "100%" : `${pct}%`}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ClapperUpload;
