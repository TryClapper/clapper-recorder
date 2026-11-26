// Clapper Recorder: no uninstall survey page.
export const syncUninstallSurvey = async () => {
  try {
    chrome.runtime.setUninstallURL("");
  } catch {}
};

export const initUninstallSurvey = () => {
  syncUninstallSurvey();
};
