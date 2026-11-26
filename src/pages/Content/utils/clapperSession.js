// Whether the person is signed in to Clapper, kept in step with chrome.storage so it can be read
// synchronously (a recording must start inside the click that asked for it). Recording needs a sign-in:
// every recording is saved to the person's Clapper workspace.
let account = null;
let known = false;
const listeners = new Set();

const set = (a) => {
  account = a ?? null;
  known = true;
  listeners.forEach((fn) => fn(account));
};

chrome.storage.local.get("clapperAccount", ({ clapperAccount }) => set(clapperAccount));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && "clapperAccount" in changes) set(changes.clapperAccount.newValue);
});

export const clapperAccount = () => account;
export const isSignedInToClapper = () => Boolean(account);
export const clapperAccountKnown = () => known;
export const onClapperAccount = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
