// Clapper: the camera and microphone are asked for when a signed-in person presses Record, never before.
// Resolves true when recording can go on: nothing to ask, or everything asked for was allowed.
import { isSignedInToClapper } from "./clapperSession";

let stopWaiting = null;

// What Record still has to ask Chrome for: devices the person hasn't switched off and hasn't refused.
export const devicesToAsk = (state) => {
  const firstTime = !state.setDevices;
  const wants = (on, device) => firstTime || (Boolean(on) && device !== "none");
  return {
    camera:
      !state.cameraPermission &&
      !state.cameraRefused &&
      (state.recordingType === "camera" || wants(state.cameraActive, state.defaultVideoInput)),
    microphone:
      !state.microphonePermission &&
      !state.microphoneRefused &&
      wants(state.micActive, state.defaultAudioInput),
  };
};

export const askForDevices = (state) => {
  // signed out: startStreaming shows the sign-in; a site that blocks both can't be asked
  if (!isSignedInToClapper() || state.sitePermissionsBlocked) return Promise.resolve(true);
  const ask = devicesToAsk(state);
  if (!ask.camera && !ask.microphone) return Promise.resolve(true);
  stopWaiting?.();
  // Chrome's screen-capture permission needs this click, and the camera/microphone question would use it up
  const capture = window.location.protocol === "chrome-extension:"
    ? Promise.resolve()
    : chrome.runtime
        .sendMessage({ type: "check-capture-permissions", isLoggedIn: state.isLoggedIn, isSubscribed: state.isSubscribed })
        .catch(() => {});
  return new Promise((resolve) => {
    const answer = (message, sender) => {
      if (sender?.tab || message.type !== "screenity-permissions" || !message.asked) return;
      stopWaiting?.();
      const allowed =
        message.success &&
        !(ask.camera && message.refused?.camera) &&
        !(ask.microphone && message.refused?.microphone);
      // a tab recording opens its picker from this page and needs a fresh click after Chrome's question
      const fresh = state.recordingType !== "region" || navigator.userActivation?.isActive !== false;
      // after the panel has taken in the answer
      setTimeout(() => resolve(Boolean(allowed && fresh)), 80);
    };
    stopWaiting = () => {
      chrome.runtime.onMessage.removeListener(answer);
      stopWaiting = null;
    };
    chrome.runtime.onMessage.addListener(answer);
    capture.then(() =>
      chrome.runtime.sendMessage({ type: "screenity-get-permissions", ask }).catch(() => {})
    );
  });
};
