// The panel's Clapper account row: "Sign in to Clapper" when signed out; once signed in, who and which
// workspace, the credits, and Sign out. The background does the sign-in (pages/Background/clapper).
import React, { useEffect, useState } from "react";

const row = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  margin: "12px 0 2px",
  padding: "10px 12px",
  borderRadius: "12px",
  background: "#F6F7FB",
  fontSize: "13px",
  lineHeight: 1.3,
  color: "#29292F",
};
const link = {
  background: "none",
  border: "none",
  padding: 0,
  cursor: "pointer",
  color: "#6E7684",
  fontSize: "12.5px",
  fontWeight: 500,
  fontFamily: "inherit",
};
const button = {
  marginLeft: "auto",
  border: "none",
  borderRadius: "8px",
  padding: "7px 12px",
  background: "#f26b1d",
  color: "#fff",
  fontWeight: 600,
  fontSize: "13px",
  cursor: "pointer",
  fontFamily: "inherit",
  whiteSpace: "nowrap",
};

const ClapperAccount = () => {
  const [account, setAccount] = useState(undefined); // undefined: still reading
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    chrome.storage.local.get("clapperAccount", ({ clapperAccount }) =>
      setAccount(clapperAccount ?? null),
    );
    // fresh name, workspace and credits each time the panel opens
    chrome.runtime.sendMessage({ type: "clapper-account" }, (a) => {
      if (chrome.runtime.lastError) return;
      if (a !== undefined) setAccount(a ?? null);
    });
    const onChange = (changes, area) => {
      if (area === "local" && "clapperAccount" in changes) {
        setAccount(changes.clapperAccount.newValue ?? null);
        setBusy(false);
      }
    };
    chrome.storage.onChanged.addListener(onChange);
    return () => chrome.storage.onChanged.removeListener(onChange);
  }, []);

  if (account === undefined) return null;

  if (!account) {
    return (
      <div style={row} data-testid="clapper-signed-out">
        <div>
          <div style={{ fontWeight: 600 }}>Save to Clapper</div>
          <div style={{ color: "#6E7684", fontSize: "12px" }}>
            {error || "Sign in to share links and polish recordings"}
          </div>
        </div>
        <button
          style={{ ...button, opacity: busy ? 0.6 : 1 }}
          disabled={busy}
          data-testid="clapper-sign-in"
          onClick={() => {
            setBusy(true);
            setError("");
            chrome.runtime.sendMessage({ type: "clapper-sign-in" }, (r) => {
              if (chrome.runtime.lastError || !r?.ok) {
                setError("Couldn't reach Clapper. Try again.");
              }
              setBusy(false);
            });
          }}
        >
          Sign in
        </button>
      </div>
    );
  }

  return (
    <div style={row} data-testid="clapper-signed-in">
      <div
        aria-hidden
        style={{
          width: "28px",
          height: "28px",
          borderRadius: "50%",
          background: "#f26b1d",
          color: "#fff",
          display: "grid",
          placeItems: "center",
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        {(account.user.name || account.user.email || "?").slice(0, 1).toUpperCase()}
      </div>
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontWeight: 600,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
          title={account.user.email}
        >
          {account.user.name}
        </div>
        <div
          style={{
            color: "#6E7684",
            fontSize: "12px",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {account.workspace.name} · {account.credits} credits
        </div>
      </div>
      <div
        style={{
          marginLeft: "auto",
          display: "flex",
          gap: "12px",
          flexShrink: 0,
        }}
      >
        <button
          style={link}
          onClick={() =>
            chrome.runtime.sendMessage({ type: "clapper-open", path: "/recordings" })
          }
        >
          Open
        </button>
        <button
          style={link}
          data-testid="clapper-sign-out"
          onClick={() => chrome.runtime.sendMessage({ type: "clapper-sign-out" })}
        >
          Sign out
        </button>
      </div>
    </div>
  );
};

export default ClapperAccount;
