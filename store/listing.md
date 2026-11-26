# Chrome Web Store listing: Clapper Recorder

Package: `npm run package:store` → `clapper-recorder-store.zip` (no fixed key, talks to https://app.tryclapper.co).
After the first upload, the store gives the extension its ID. Before people sign in with it, add that ID to
Clapper's `LF_RECORDER_EXTENSION_IDS` (the Allow page trusts only listed IDs), and to switch on
tryclapper.co/recorder set `VITE_RECORDER_STORE_URL` to the listing's address and add `"/recorder": "recorder"`
to `PAGES` in `deploy/aws/site-router.js`.

## Store listing

**Name:** Clapper Recorder - Screen Recorder & Annotation Tool

**Summary (132 max):** Record your screen, camera and voice. Each recording saves to Clapper with a share link, ready to polish into a product video.

**Category:** Productivity (Workflow & Planning)  **Language:** English

**Description:**

Record your screen, camera and voice, and share it with a link the moment you press Stop.

Clapper Recorder is a screen recorder for showing how things work: a product walkthrough, a bug report, a
quick answer to a question. Every recording saves to your Clapper workspace and opens there with a link you can
send. When it needs to look its best, one click turns it into a polished product video: a clean script from
what you said, a voice-over in time with your clicks, and zooms where you click.

Record
• A tab, a window or your whole screen
• Your camera in a bubble, with background blur or effects
• Your microphone and the tab's sound
• Draw, add arrows and text, highlight clicks, blur private parts of the page
• Pause and resume, countdown, teleprompter, keyboard shortcuts

Share
• Saves to your Clapper workspace on its own after Stop
• A share link anyone can watch, until you turn it off
• Your recent recordings right in the panel

Polish (optional, uses Clapper credits)
• A clean script written from what you said
• A voice-over in sync with your clicks
• Zooms where you click, and a tidied-up screen

Recording, saving and sharing are free. Polishing uses credits: 10 for each started minute, shown first and
charged only if it works.

Clapper Recorder records only after you press Start, and only the tab you're on or the window or screen you
choose in Chrome's own prompt. It doesn't collect your browsing history.

Built on Screenity (GPLv3). Source code: https://github.com/TryClapper/clapper-recorder.

**Website:** https://tryclapper.co  **Support:** the chat on tryclapper.co  **Privacy policy:** https://tryclapper.co/privacy

## Privacy practices

**Single purpose:** Record the screen, camera and microphone, and save the recording to the person's Clapper
workspace to share or polish.

**Permission justifications:**
- `tabCapture`, `desktopCapture` (optional): record the tab, window or screen the person picks.
- `activeTab`, `tabs`: know which tab is being recorded, name the recording after it, and open the recording's
  page in Clapper after Stop.
- `scripting`, host permission `<all_urls>`: show the recording panel, camera bubble and drawing tools on the
  page being recorded. The extension doesn't read or collect page content.
- `storage`, `unlimitedStorage`: keep the sign-in, settings and the recording on the computer until it's saved
  to Clapper (recordings can be large).
- `downloads`: let the person download a recording.
- `offscreen` (optional): record in the background while the person uses other tabs.
- `system.display`: pick the right screen when recording on more than one monitor.
- `power`: keep the computer awake while recording.
- `alarms` (optional): the recording timer.
- `clipboardWrite` (optional): copy a recording's share link.

**Remote code:** No. All code is in the package.

**Data usage (what to tick):**
- Personally identifiable information: email and name (from the Clapper sign-in).
- Authentication information: the Clapper sign-in token, kept on the computer.
- Website content: the recordings the person makes (screen, camera, sound) and the recorded page's title.
- Not collected: health, financial, personal communications, location, web history, user activity. (Clicks
  are drawn on the recording if the person turns on click highlights; nothing about them is sent separately.)

Certify: not sold to third parties; not used or transferred for purposes unrelated to the single purpose; not
used to determine creditworthiness or for lending.

## Screenshots (1280×800)

`store/screenshots/`: 1 the panel, 2 the recording in Clapper with its share link, 3 the share page,
4 Your videos, 5 the first-run page.
