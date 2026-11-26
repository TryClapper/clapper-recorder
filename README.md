# Clapper Recorder

A free screen recorder for Chrome, from [Clapper](https://tryclapper.co).

Record your tab, a window, your whole screen, part of a page, or just your camera, with your
microphone and the tab's sound. While you record you can draw on the page, add text, arrows and shapes,
highlight clicks and the cursor, blur anything private, zoom, pause, and read from a teleprompter.
Afterwards, cut, trim, crop and export as MP4, GIF or WebM, all on your own computer.

Signed in to Clapper (coming next), a recording goes straight to your Clapper workspace with a share link,
and one click turns it into a polished video: a cleaned-up screen, a script, a voice-over and zooms.

## Built on Screenity

Clapper Recorder is a fork of [Screenity](https://github.com/alyssaxuu/screenity) by Alyssa X, used under
the GNU General Public License v3. Thank you to Alyssa and Screenity's contributors.
What we changed is listed in [CHANGES.md](CHANGES.md). Screenity's name and logo are theirs; Clapper
Recorder is not made, endorsed or supported by Screenity.

## Licence

GNU GPL v3, the same as Screenity: see [LICENSE](LICENSE). Third-party code: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Run it from source

1. Node 18 or newer.
2. `npm ci`
3. `npm run build:local`
4. Open `chrome://extensions`, turn on **Developer mode**, press **Load unpacked** and pick the `build` folder.

`npm run dev` rebuilds as you edit. `npm run package` makes `extension.zip` for the Chrome Web Store.

## Help and bugs

Help: [tryclapper.co/recorder](https://tryclapper.co/recorder). Bugs:
[GitHub issues](https://github.com/TryClapper/clapper-recorder/issues).
