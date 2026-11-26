// The Clapper layer's background wiring: panel messages and the hand-over from Clapper's sign-in page.
import { registerMessage } from "../../../messaging/messageRouter";
import { APP_BASE, finishSignIn, loadAccount, signOut, startSignIn } from "./auth";

export const initClapper = () => {
  registerMessage("clapper-sign-in", (_message, sender) =>
    startSignIn(sender?.tab?.id).catch((e) => ({ ok: false, error: e.message })),
  );
  registerMessage("clapper-sign-out", () => signOut());
  registerMessage("clapper-account", () => loadAccount());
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
