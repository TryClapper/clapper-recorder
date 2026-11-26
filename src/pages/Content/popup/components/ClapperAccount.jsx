// Clapper sign-in in the panel. Signed out, the panel is only this sign-in screen: recordings are saved to
// the person's Clapper workspace, so there is nothing to record into yet. Signed in, a row under the
// recording controls shows who and where, with Sign out. The background does the sign-in
// (pages/Background/clapper).
import React, { useEffect, useState } from "react";
import {
  clapperAccount,
  clapperAccountKnown,
  onClapperAccount,
} from "../../utils/clapperSession";

// undefined while chrome.storage is still being read
export const useClapperAccount = () => {
  const [account, setAccount] = useState(
    clapperAccountKnown() ? clapperAccount() : undefined,
  );
  useEffect(() => {
    const off = onClapperAccount(setAccount);
    if (clapperAccountKnown()) setAccount(clapperAccount());
    // fresh name, workspace and credits each time the panel opens
    chrome.runtime.sendMessage({ type: "clapper-account" }, () => {
      void chrome.runtime.lastError;
    });
    return off;
  }, []);
  return account;
};

export const ClapperSignIn = () => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="ClapperSignIn" data-testid="clapper-signed-out">
      <h2 className="ClapperSignInTitle">Sign in to start recording</h2>
      <p className="ClapperSignInText">
        Your recordings are saved to your Clapper workspace, ready to share
        with a link or turn into a polished video.
      </p>
      <button
        className="main-button recording-button no-dot ClapperSignInButton"
        disabled={busy}
        data-testid="clapper-sign-in"
        onClick={() => {
          setBusy(true);
          setError("");
          chrome.runtime.sendMessage({ type: "clapper-sign-in" }, (r) => {
            if (chrome.runtime.lastError || !r?.ok) {
              setError("Clapper didn't answer. Check your connection and try again.");
            }
            setBusy(false);
          });
        }}
      >
        <span className="main-button-label">
          {busy ? "Opening Clapper…" : "Sign in to Clapper"}
        </span>
      </button>
      {error ? (
        <p className="ClapperSignInError" role="alert">
          {error}
        </p>
      ) : (
        <p className="ClapperSignInNote">
          New to Clapper? The same button creates your account.
        </p>
      )}
    </div>
  );
};

export const ClapperAccountRow = ({ account }) => (
  <div className="ClapperAccountRow" data-testid="clapper-signed-in">
    <div className="ClapperAvatar" aria-hidden>
      {(account.user.name || account.user.email || "?").slice(0, 1).toUpperCase()}
    </div>
    <div className="ClapperAccountText">
      <div className="ClapperAccountName" title={account.user.email}>
        {account.user.name}
      </div>
      <div className="ClapperAccountMeta">
        {account.workspace.name}, {account.credits} credits
      </div>
    </div>
    <button
      className="ClapperAccountAction"
      onClick={() =>
        chrome.runtime.sendMessage({ type: "clapper-open", path: "/recordings" })
      }
    >
      Open Clapper
    </button>
    <button
      className="ClapperAccountAction"
      data-testid="clapper-sign-out"
      onClick={() => chrome.runtime.sendMessage({ type: "clapper-sign-out" })}
    >
      Sign out
    </button>
  </div>
);
