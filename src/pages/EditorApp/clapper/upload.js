// Saving a finished recording to Clapper from the editor page, in pieces (Clapper's /api/recorder/uploads):
// start, send each piece (a few tries each, so a dropped connection costs one piece), then finish. The token
// comes from the background, which refreshes it.

const token = () =>
  new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type: "clapper-token" }, (r) => {
      if (chrome.runtime.lastError || !r?.ok) {
        reject(new Error(r?.error === "signed-out" ? "signed-out" : "no-token"));
      } else resolve(r);
    });
  });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const messageOf = async (res) => {
  try {
    const body = await res.json();
    return body?.error?.message || `Clapper answered ${res.status}`;
  } catch {
    return `Clapper answered ${res.status}`;
  }
};

const call = async (path, init = {}) => {
  const { token: t, base } = await token();
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: { ...(init.headers || {}), Authorization: `Bearer ${t}` },
  });
  if (res.status === 401) throw new Error("signed-out");
  return res;
};

/**
 * @param {Blob} blob the recording
 * @param {{title?: string, onProgress?: (fraction: number) => void, signal?: {stopped: boolean}}} opts
 * @returns {Promise<{projectId: string, page: string}>}
 */
export const uploadToClapper = async (blob, { title = "", onProgress, signal } = {}) => {
  const type = (blob.type || "video/webm").split(";")[0];
  const ext = type === "video/mp4" ? "mp4" : "webm";
  const startRes = await call("/api/recorder/uploads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      filename: `recording.${ext}`,
      contentType: type,
      bytes: blob.size,
      title: title.slice(0, 120),
    }),
  });
  if (!startRes.ok) throw new Error(await messageOf(startRes));
  const { projectId, partBytes, parts } = await startRes.json();

  let sent = 0;
  for (let n = 0; n < parts; n++) {
    const piece = blob.slice(n * partBytes, Math.min(blob.size, (n + 1) * partBytes));
    for (let attempt = 1; ; attempt++) {
      if (signal?.stopped) throw new Error("stopped");
      try {
        const r = await call(`/api/recorder/uploads/${projectId}/parts/${n}`, {
          method: "PUT",
          headers: { "Content-Type": "application/octet-stream" },
          body: piece,
        });
        if (r.ok) break;
        if (r.status < 500 || attempt >= 4) throw new Error(await messageOf(r));
      } catch (e) {
        if (e.message === "signed-out" || attempt >= 4) throw e;
      }
      await sleep(1000 * 2 ** attempt);
    }
    sent += piece.size;
    onProgress?.(sent / blob.size);
  }

  const done = await call(`/api/recorder/uploads/${projectId}/complete`, { method: "POST" });
  if (!done.ok) throw new Error(await messageOf(done));
  return done.json();
};

export const isSignedIn = async () =>
  Boolean((await chrome.storage.local.get("clapperAccount")).clapperAccount);
