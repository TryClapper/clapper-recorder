# Changes from Screenity

Forked from Screenity at commit `e9abefc` (version 4.8.2), 2026-11-26.

- Renamed to Clapper Recorder in every language; Clapper's logo, icons and orange colours.
- Screenity's cloud (Pro) mode stays switched off; its Pro, review and support banners are removed from
  the editor.
- Google Drive saving is switched off (it needs a Google sign-in app of our own).
- Help, feedback and bug links point to tryclapper.co and this repo's GitHub issues; no uninstall survey.
- The extension accepts messages only from app.tryclapper.co (and the local Clapper app) instead of
  app.screenity.io.
- The first-run page shows a still picture of the recorder instead of Screenity's animation.

## Sign in to Clapper (0.1.0)

- The panel has a Clapper account row: **Sign in** opens Clapper's Allow page (OAuth 2 with PKCE; the
  extension registers itself once). Clapper's `/recorder/connected` page hands the result back over
  `externally_connectable`; the extension checks its state, swaps the code for tokens and closes the tab.
  Signed in, the row shows the name, workspace and credits, with **Open** and **Sign out**.
- Tokens are kept under `clapperAuth` (refreshed a minute before they run out); Screenity's own login keys
  are untouched. A token only works on Clapper's `/api/recorder` routes.
- The manifest's public `key` fixes the dev build's ID (`ohdliaikocmmfcngphenmjfdfbjappeb`), which Clapper
  trusts. The Chrome Web Store build drops `key`; its store ID goes in Clapper's `LF_RECORDER_EXTENSION_IDS`.
- `CLAPPER_APP_BASE` (build time): `http://localhost:5173` for local builds, `https://app.tryclapper.co`
  otherwise.

## Sign-in first, Clapper look

- Recording needs a Clapper sign-in: signed out, the panel is only "Sign in to start recording", and every
  start (panel, toolbar, shortcut, teleprompter) is turned back to it (`ContentState.startStreaming`).
  Recordings will be saved to Clapper automatically (next step).
- The panel follows Clapper's app: Inter, Clapper's greys, smaller corners, a lighter shadow; Start
  recording is solid orange with a record dot and a keycap shortcut (no glow); camera/mic rows are
  outlined; "Off" is a quiet grey chip; the account row sits at the foot of the panel.

## Recordings save to Clapper

- After Stop, once the editor page has the finished recording, it is saved to the signed-in workspace in
  8 MB pieces (each retried a few times), with a progress screen; then the tab opens the recording's page
  in Clapper (play, share link, Make it polished, Delete). If saving fails: Try again, or keep it here.
- The recording is named after the page it was made on (`clapperRecordingTitle`, set at start).
- Only the extension's own pages get a Clapper token (`clapper-token`), never a content script.

## Camera and microphone

- Asked for when a signed-in person presses Record (or Allow / Try again), never when the panel opens. Opening the
  panel only checks what Chrome already allows. The camera bubble, mic meter and toolbar aren't drawn signed out,
  and the bubble and meter wait for Chrome's answer. Signed out, closing the panel closes everything.
- Asked for only once signed in (sign-in first, then Chrome's camera/mic question), and one question at a time.
- Refused: the panel says which device, why it matters, how to allow it (Open settings), Try again; it checks
  again when you come back to the tab. Screenity's "Check your permissions" modal and its "Don't show again" are gone.
- Cancelling the share picker says recording didn't start and what to pick.

## Your videos

- The panel's "Your videos" tab lists the 12 newest recordings in the signed-in workspace (picture, length,
  Recorded / Polishing / Polished, when); each opens its page in Clapper, plus "See all in Clapper".
  Replaces Screenity's local/cloud video list. The panel always shows the Clapper mark at the top.

## First-run page

- setup.html is Clapper's: pin it, sign in to Clapper, record; each step ticks itself off (pinned to the
  toolbar, signed in, panel opened from the toolbar). Replaces Screenity's "You're all set" page and its old
  panel picture.
