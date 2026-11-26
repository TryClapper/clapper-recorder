// Clapper: the panel's "Your videos" tab, the newest recordings in the signed-in workspace. Each opens its
// page in Clapper; "See all in Clapper" opens the Recordings list.
import React, { useCallback, useEffect, useState } from "react";

const STATUS = {
  plain: "Recorded",
  uploading: "Uploading",
  upload_failed: "Upload failed",
  queued: "Polishing",
  running: "Polishing",
  done: "Polished",
  succeeded: "Polished",
  failed: "Polish failed",
};

const mmss = (s) => {
  const t = Math.max(0, Math.round(s || 0));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};

const ago = (iso) => {
  const then = new Date(iso).getTime();
  const min = Math.round((Date.now() - then) / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return d === 1 ? "yesterday" : `${d} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

const open = (path) => chrome.runtime.sendMessage({ type: "clapper-open", path });

const ClapperVideos = () => {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setError("");
    chrome.runtime.sendMessage({ type: "clapper-recordings" }, (r) => {
      if (chrome.runtime.lastError || !r?.ok) {
        setError("Your videos couldn't be loaded. Check your connection and try again.");
        setRows((prev) => prev ?? []);
        return;
      }
      setRows(r.recordings);
    });
  }, []);

  useEffect(load, [load]);

  if (rows === null) {
    return (
      <div className="clapper-videos" data-testid="clapper-videos" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="clapper-video skeleton">
            <div className="clapper-video-pic" />
            <div className="clapper-video-text">
              <div className="bar" />
              <div className="bar short" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="clapper-videos" data-testid="clapper-videos">
      {error ? (
        <div className="clapper-videos-empty" role="alert">
          <p>{error}</p>
          <button className="clapper-videos-link" onClick={load}>
            Try again
          </button>
        </div>
      ) : rows.length === 0 ? (
        <div className="clapper-videos-empty">
          <p className="clapper-videos-empty-title">No recordings yet</p>
          <p>Your recordings show up here once they're saved to Clapper.</p>
        </div>
      ) : (
        <ul className="clapper-video-list">
          {rows.map((r) => (
            <li key={r.projectId}>
              <button
                className="clapper-video"
                onClick={() => open(`/recordings/${r.projectId}`)}
                data-testid="clapper-video"
              >
                <span className="clapper-video-pic">
                  {r.picture ? <img src={r.picture} alt="" /> : null}
                  <span className="clapper-video-length">{mmss(r.seconds)}</span>
                </span>
                <span className="clapper-video-text">
                  <span className="clapper-video-title">{r.title}</span>
                  <span className="clapper-video-meta">
                    <span className={`clapper-video-status s-${r.status}`}>{STATUS[r.status] || "Saved"}</span>
                    <span>{ago(r.createdAt)}</span>
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button className="clapper-videos-all" onClick={() => open("/recordings")}>
        See all in Clapper
      </button>
    </div>
  );
};

export default ClapperVideos;
