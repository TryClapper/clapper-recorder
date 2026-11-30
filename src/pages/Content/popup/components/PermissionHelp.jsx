// Clapper: shown in the panel when the person refused the camera or the microphone. Chrome won't ask again
// on its own once refused, so this says what's off, how to allow it, and offers to try again.
import React, { useContext } from "react";
import { contentStateContext } from "../../context/ContentState";

const what = (camera, mic) =>
  camera && mic ? "camera and microphone" : camera ? "camera" : "microphone";

const PermissionHelp = () => {
  const [contentState, setContentState] = useContext(contentStateContext);
  const camera = Boolean(contentState.cameraRefused);
  const mic = Boolean(contentState.microphoneRefused);
  if ((!camera && !mic) || contentState.sitePermissionsBlocked) return null;
  const devices = what(camera, mic);

  const tryAgain = () =>
    setContentState((prev) => ({ ...prev, permissionsAskFor: { camera, microphone: mic }, permissionsAsk: (prev.permissionsAsk || 0) + 1 }));
  const openSettings = () => chrome.runtime.sendMessage({ type: "extension-media-permissions" });

  return (
    <div className="clapper-permission" role="alert" data-testid="clapper-permission">
      <div className="clapper-permission-title">Clapper Recorder can't use your {devices}</div>
      <p className="clapper-permission-text">
        {mic
          ? "Without the microphone your recording has no voice, so it can't be made into a polished video."
          : "Your recording won't show your camera."}
      </p>
      <ol className="clapper-permission-steps">
        <li>Press <strong>Open settings</strong>.</li>
        <li>
          Set {camera && mic ? <><strong>Camera</strong> and <strong>Microphone</strong></> : <strong>{camera ? "Camera" : "Microphone"}</strong>} to{" "}
          <strong>Allow</strong>.
        </li>
        <li>Come back to this tab. Clapper checks again by itself.</li>
      </ol>
      <div className="clapper-permission-actions">
        <button className="clapper-permission-primary" onClick={openSettings}>
          Open settings
        </button>
        <button className="clapper-permission-secondary" onClick={tryAgain}>
          Try again
        </button>
      </div>
    </div>
  );
};

export default PermissionHelp;
