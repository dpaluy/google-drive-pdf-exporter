/**
 * Popup script — sends export commands to the content script via chrome.tabs messaging.
 */

document.addEventListener('DOMContentLoaded', () => {
  const btnPdf     = document.getElementById('btnExportPdf');
  const btnImages  = document.getElementById('btnExportImages');
  const statusEl   = document.getElementById('status');
  const qualitySel = document.getElementById('quality');
  const formatSel  = document.getElementById('format');
  const layoutSel  = document.getElementById('layout');
  const scrollChk  = document.getElementById('autoScroll');

  function showStatus(msg, type = 'info') {
    statusEl.textContent = msg;
    statusEl.className = `status ${type}`;
  }

  function hideStatus() {
    statusEl.className = 'status hidden';
  }

  function getOptions() {
    return {
      quality:     parseFloat(qualitySel.value),
      format:      formatSel.value,
      layout:      layoutSel.value,
      autoScroll:  scrollChk.checked,
    };
  }

  function setButtonsDisabled(disabled) {
    btnPdf.disabled = disabled;
    btnImages.disabled = disabled;
  }

  async function sendCommand(action) {
    hideStatus();
    setButtonsDisabled(true);

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab || !tab.url || !tab.url.includes('drive.google.com')) {
        showStatus('Please open a Google Drive document preview first.', 'error');
        setButtonsDisabled(false);
        return;
      }

      const options = getOptions();
      showStatus(action === 'exportPdf' ? 'Exporting PDF…' : 'Downloading images…', 'info');

      chrome.tabs.sendMessage(tab.id, { action, options }, (response) => {
        if (chrome.runtime.lastError) {
          showStatus('Error: ' + chrome.runtime.lastError.message, 'error');
          setButtonsDisabled(false);
          return;
        }
        if (response && response.error) {
          showStatus('Error: ' + response.error, 'error');
        } else if (response && response.success) {
          const msg = response.message || 'Done!';
          showStatus(msg, 'success');
        } else if (response && response.warning) {
          showStatus(response.warning, 'warning');
        }
        setButtonsDisabled(false);
      });
    } catch (e) {
      showStatus('Error: ' + e.message, 'error');
      setButtonsDisabled(false);
    }
  }

  btnPdf.addEventListener('click', () => sendCommand('exportPdf'));
  btnImages.addEventListener('click', () => sendCommand('exportImages'));
});
