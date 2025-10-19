const vscode = require('vscode');
const { listDevices, forward } = require('../../platform/adb');
const { InspectorClient } = require('../../platform/inspectorClient');

async function connectInteractive(cfg) {
  // simple helper used by extension.js if needed
  const port = cfg.port || 7111;
  const token = cfg.token || '';
  const devices = await listDevices();
  const pick = await vscode.window.showQuickPick(devices, { title: 'Select device' });
  if (!pick) return null;
  await forward(pick, port, port);
  const c = new InspectorClient(`http://127.0.0.1:${port}`, token || undefined);
  return { client: c, deviceId: pick, port };
}

module.exports = { connectInteractive };
