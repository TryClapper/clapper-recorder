// The Clapper layer's background wiring: panel messages and the hand-over from Clapper's sign-in page.
import { registerMessage } from "../../../messaging/messageRouter";
import { APP_BASE, accessToken, clapperFetch, finishSignIn, loadAccount, signOut, startSignIn } from "./auth";

export const initClapper = () => {
  registerMessage("clapper-sign-in", (_message, sender) =>
    startSignIn(sender?.tab?.id).catch((e) => ({ ok: false, error: e.message })),
  );
  registerMessage("clapper-sign-out", () => signOut());
  registerMessage("clapper-account", () => loadAccount());
  // the editor page uploads the finished recording itself (a Blob can't cross messages); only our own
  // extension pages get a token, never a content script running inside a website
  registerMessage("clapper-token", async (_message, sender) => {
    const ours = chrome.runtime.getURL("");
    if (sender?.id !== chrome.runtime.id || !String(sender?.url || "").startsWith(ours)) {
      return { ok: false, error: "not-allowed" };
    }
    const token = await accessToken();
    return token ? { ok: true, token, base: APP_BASE } : { ok: false, error: "signed-out" };
  });
  // the panel's "Your videos": the newest recordings, each with a small picture (as a data: URL, since the
  // panel runs inside websites and can't fetch from Clapper itself)
  registerMessage("clapper-recordings", async () => {
    try {
      const r = await clapperFetch("/api/recorder/recordings?limit=12");
      if (!r.ok) return { ok: false, error: `Clapper answered ${r.status}` };
      const rows = await r.json();
      const pictures = await Promise.all(
        rows.map(async (row) => {
          if (!row.poster) return null;
          try {
            const p = await clapperFetch(row.poster);
            if (!p.ok) return null;
            const bytes = new Uint8Array(await p.arrayBuffer());
            let bin = "";
            for (let i = 0; i < bytes.length; i += 0x8000) {
              bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
            }
            return `data:image/jpeg;base64,${btoa(bin)}`;
          } catch {
            return null;
          }
        }),
      );
      return { ok: true, recordings: rows.map((row, i) => ({ ...row, picture: pictures[i] })) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  registerMessage("clapper-open", (message) => {
    const path = typeof message.path === "string" && message.path.startsWith("/") ? message.path : "/";
    chrome.tabs.create({ url: `${APP_BASE}${path}`, active: true });
    return { ok: true };
  });

  chrome.runtime.onMessageExternal.addListener((message, sender, sendResponse) => {
    if (message?.type !== "clapper-sign-in-result") return false;
    finishSignIn(message, sender)
      .then(sendResponse)
      .catch((e) => sendResponse({ ok: false, error: e.message }));
    return true;
  });
};
