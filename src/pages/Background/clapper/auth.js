// Clapper sign-in for the extension (OAuth 2 with PKCE against Clapper's own server).
//
// 1. "Sign in to Clapper" registers the extension as an app once (dynamic registration), then opens
//    Clapper's Allow page in a tab: the person signs in there if needed, picks the workspace and allows.
// 2. Clapper sends that tab to its /recorder/connected page, which hands the code to us with
//    chrome.runtime.sendMessage (only Clapper's site can: manifest externally_connectable).
// 3. We check the state we sent, swap the code (plus our secret verifier) for tokens, load who is signed in,
//    close the tab and go back to the tab the person started from.
//
// Storage (chrome.storage.local), separate from Screenity's own login keys:
//   clapperAuth     { accessToken, refreshToken, expiresAt, clientId }   (background only)
//   clapperAccount  { user: {name, email}, workspace: {id, name}, credits }   (the panel shows this)
//   clapperClient   { clientId, redirectUri }   (the registration, reused)
//   clapperPending  { state, verifier, clientId, redirectUri, returnTabId, at }   (a sign-in under way)

export const APP_BASE = process.env.CLAPPER_APP_BASE;
const RESOURCE = `${APP_BASE}/recorder`;
const SCOPE = "recorder";
const PENDING_MS = 30 * 60 * 1000; // as long as an email sign-in link lasts, and some
const REFRESH_EARLY_MS = 60 * 1000;

const redirectUri = () =>
  `${APP_BASE}/recorder/connected?ext=${chrome.runtime.id}`;

const b64url = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

const randomString = (n = 32) =>
  b64url(crypto.getRandomValues(new Uint8Array(n)));

const challengeFor = async (verifier) =>
  b64url(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)),
  );

const get = async (key) => (await chrome.storage.local.get(key))[key];

const registeredClient = async () => {
  const uri = redirectUri();
  const saved = await get("clapperClient");
  if (saved?.clientId && saved.redirectUri === uri) return saved.clientId;
  const r = await fetch(`${APP_BASE}/api/oauth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_name: "Clapper Recorder",
      redirect_uris: [uri],
    }),
  });
  if (!r.ok) throw new Error(`Couldn't reach Clapper (${r.status})`);
  const { client_id: clientId } = await r.json();
  await chrome.storage.local.set({
    clapperClient: { clientId, redirectUri: uri },
  });
  return clientId;
};

export const startSignIn = async (returnTabId) => {
  const clientId = await registeredClient();
  const verifier = randomString(48);
  const state = randomString(16);
  const uri = redirectUri();
  await chrome.storage.local.set({
    clapperPending: {
      state,
      verifier,
      clientId,
      redirectUri: uri,
      returnTabId: returnTabId ?? null,
      at: Date.now(),
    },
  });
  const q = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: uri,
    code_challenge: await challengeFor(verifier),
    code_challenge_method: "S256",
    state,
    scope: SCOPE,
    resource: RESOURCE,
  });
  await chrome.tabs.create({
    url: `${APP_BASE}/api/oauth/authorize?${q}`,
    active: true,
  });
  return { ok: true };
};

const tokenRequest = async (fields) => {
  const r = await fetch(`${APP_BASE}/api/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ ...fields, resource: RESOURCE }),
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(body.error_description || body.error || r.status);
    err.ended = body.error === "invalid_grant";
    throw err;
  }
  return body;
};

const saveTokens = async (t, clientId) => {
  await chrome.storage.local.set({
    clapperAuth: {
      accessToken: t.access_token,
      refreshToken: t.refresh_token,
      expiresAt: Date.now() + (t.expires_in || 3600) * 1000,
      clientId,
    },
  });
};

// The result handed over by Clapper's /recorder/connected page.
export const finishSignIn = async (message, sender) => {
  if (sender?.origin !== APP_BASE) return { ok: false, error: "wrong-site" };
  const pending = await get("clapperPending");
  if (!pending || message.state !== pending.state) {
    return { ok: false, error: "no-sign-in" };
  }
  await chrome.storage.local.remove("clapperPending");
  const done = async () => {
    if (pending.returnTabId) {
      try {
        const tab = await chrome.tabs.update(pending.returnTabId, {
          active: true,
        });
        if (tab?.windowId)
          await chrome.windows.update(tab.windowId, { focused: true });
      } catch {}
    }
    if (sender.tab?.id) {
      // after the page has shown its message for a moment
      setTimeout(() => chrome.tabs.remove(sender.tab.id).catch(() => {}), 1200);
    }
  };
  if (message.error || !message.code) {
    await done();
    return { ok: false, error: message.error || "cancelled" };
  }
  if (Date.now() - pending.at > PENDING_MS) return { ok: false, error: "too-late" };
  const t = await tokenRequest({
    grant_type: "authorization_code",
    code: message.code,
    redirect_uri: pending.redirectUri,
    client_id: pending.clientId,
    code_verifier: pending.verifier,
  });
  await saveTokens(t, pending.clientId);
  await loadAccount();
  await done();
  return { ok: true };
};

let refreshing = null;

// A working access token, refreshed when it is about to run out; null when signed out.
export const accessToken = async () => {
  const auth = await get("clapperAuth");
  if (!auth) return null;
  if (auth.expiresAt - REFRESH_EARLY_MS > Date.now()) return auth.accessToken;
  // one refresh at a time: a refresh token works once
  refreshing ??= (async () => {
    try {
      const t = await tokenRequest({
        grant_type: "refresh_token",
        refresh_token: auth.refreshToken,
        client_id: auth.clientId,
      });
      await saveTokens(t, auth.clientId);
      return t.access_token;
    } catch (e) {
      if (e.ended) await signOut(); // disconnected in Clapper, or 30 days unused
      return null;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
};

// fetch() to Clapper as the signed-in person.
export const clapperFetch = async (path, init = {}) => {
  const token = await accessToken();
  if (!token) throw new Error("signed-out");
  const r = await fetch(`${APP_BASE}${path}`, {
    ...init,
    headers: { ...(init.headers || {}), Authorization: `Bearer ${token}` },
  });
  if (r.status === 401) {
    await signOut(); // the connection was ended in Clapper
    throw new Error("signed-out");
  }
  return r;
};

// Who is signed in, fresh from Clapper (kept for the panel). Null when signed out.
export const loadAccount = async () => {
  if (!(await get("clapperAuth"))) return null;
  try {
    const r = await clapperFetch("/api/recorder/me");
    if (!r.ok) throw new Error(String(r.status));
    const account = await r.json();
    await chrome.storage.local.set({ clapperAccount: account });
    return account;
  } catch (e) {
    if (e.message === "signed-out") return null;
    return (await get("clapperAccount")) ?? null; // offline: what we had
  }
};

export const signOut = async () => {
  await chrome.storage.local.remove([
    "clapperAuth",
    "clapperAccount",
    "clapperPending",
  ]);
  return { ok: true };
};
