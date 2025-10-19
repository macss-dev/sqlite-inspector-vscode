const vscode = require('vscode');
const { ExplorerProvider } = require('./features/explorer/explorerProvider');
const { listDevices, forward, removeForward } = require('./platform/adb');
const { InspectorClient } = require('./platform/inspectorClient');
const { ResultsPanel } = require('./features/query/resultsPanel');
const { registerExportCommands } = require('./features/export/exportCommands');
const { setLast, getLast } = require('./features/query/lastResultStore');
const { runSelectionCommand } = require('./features/query/runSelection');

let client = null;
let panel = null;
let connected = null; // { id, port }
let explorer;
let extensionContext = null;
let outputChannel = null;

function log(msg) {
  try {
    const t = new Date().toISOString();
    if (outputChannel) outputChannel.appendLine(`[${t}] ${msg}`);
  } catch (_) {}
}

function activate(context) {
  extensionContext = context;
  outputChannel = vscode.window.createOutputChannel('SQLite Inspector');
  context.subscriptions.push(outputChannel);
  log('Extension activated');
  const getClient = () => client;
  explorer = new ExplorerProvider(getClient);
  context.subscriptions.push(vscode.window.registerTreeDataProvider('sqliteInspectorView', explorer));

  // comandos públicos y de contexto
  context.subscriptions.push(
    vscode.commands.registerCommand('sqliteInspector.connect', connect),
    vscode.commands.registerCommand('sqliteInspector.disconnect', disconnect),
    vscode.commands.registerCommand('sqliteInspector.refresh', refresh),
    vscode.commands.registerCommand('sqliteInspector.openSqlConsole', openSqlConsole),
    vscode.commands.registerCommand('sqliteInspector.runSelection', () => runSelectionCommand(getClient)),
    vscode.commands.registerCommand('sqliteInspector.toggleSchemaWrites', toggleDDL),
    vscode.commands.registerCommand('sqliteInspector.refreshTree', () => explorer.refresh()),
    vscode.commands.registerCommand('sqliteInspector.reconnect', reconnect),
    vscode.commands.registerCommand('sqliteInspector.refreshDb', async (node) => { explorer.refresh(); }),
    vscode.commands.registerCommand('sqliteInspector.selectAll', async (node) => {
      if (!client) return vscode.window.showErrorMessage('Connect first.');
      const res = await client.query(node.dbName, `SELECT * FROM "${node.tableName}" LIMIT ${getCfg('pageSize')}`, [], 0, 0);
      setLast(res);
      getPanel().renderResult(res);
    }),
    vscode.commands.registerCommand('sqliteInspector.countRows', async (node) => {
      if (!client) return vscode.window.showErrorMessage('Connect first.');
      const res = await client.query(node.dbName, `SELECT COUNT(*) AS count FROM "${node.tableName}"`, [], 0, 0);
      setLast(res);
      getPanel().renderResult(res);
    }),
    vscode.commands.registerCommand('sqliteInspector.openSchema', async (node) => {
      if (!client) return vscode.window.showErrorMessage('Connect first.');
      const s = await client.schema(node.dbName, node.tableName);
      const doc = await vscode.workspace.openTextDocument({ language: 'sql', content: s.createSql || '-- (no create sql)' });
      vscode.window.showTextDocument(doc, { preview: false });
    })
  );

  // register export commands (uses lastResultStore)
  registerExportCommands(context, () => getLast());

  function getPanel() { panel ??= new ResultsPanel(); return panel; }

  function getCfg(key) { return vscode.workspace.getConfiguration('sqliteInspector').get(key); }
}

async function connect() {
  const cfg = vscode.workspace.getConfiguration('sqliteInspector');
  const port = cfg.get('port') || 7111;
  const token = cfg.get('token') || '';

  return vscode.window.withProgress({
    location: vscode.ProgressLocation.Notification,
    title: 'SQLite Inspector: Connecting...',
    cancellable: false
  }, async (progress) => {
    try {
  progress.report({ message: 'Detecting ADB devices...' });
  log('Detecting ADB devices...');
  const devices = await listDevices();
      if (devices.length === 0) return vscode.window.showErrorMessage('No ADB devices.');

  const pick = await vscode.window.showQuickPick(devices, { title: 'Select device' });
  log(`Device chosen: ${pick}`);
      if (!pick) return;

  progress.report({ message: 'Revalidating device...' });
  log('Revalidating device...');
  const fresh = await listDevices();
  if (!fresh.includes(pick)) return vscode.window.showErrorMessage('Device disappeared.');

  progress.report({ message: `Forwarding port ${port}...` });
  log(`Forwarding port ${port} to device ${pick}...`);
  await forward(pick, port, port);

  progress.report({ message: 'Connecting to inspector...' });
  log('Connecting to inspector HTTP endpoint...');
  const c = new InspectorClient(`http://127.0.0.1:${port}`, token || undefined);
  const h = await c.health();

      client = c;
      connected = { id: pick, port };
      log(`Connected to ${h.package} (allowSchema=${h.allowSchema})`);
      vscode.window.showInformationMessage(`Connected to ${h.package} (DDL:${h.allowSchema ? 'ON':'OFF'})`);
      // persist last device for reconnects
      try { extensionContext.globalState.update('sqliteInspector.deviceId', pick); } catch (_) {}
      explorer.refresh();
    } catch (e) {
      log(`connect error: ${String(e.message || e)}`);
      vscode.window.showErrorMessage(String(e.message || e));
    }
  });
}

// Reconnect command: remove existing forward and re-create it using saved deviceId
async function reconnect() {
  const cfg = vscode.workspace.getConfiguration('sqliteInspector');
  const port = cfg.get('port') || 7111;
  const token = cfg.get('token') || '';
  const saved = extensionContext?.globalState?.get('sqliteInspector.deviceId');
  if (!saved) return vscode.window.showErrorMessage('No saved device to reconnect to.');

  return vscode.window.withProgress({
    location: vscode.ProgressLocation.Notification,
    title: 'SQLite Inspector: Reconnecting...',
    cancellable: false
  }, async (progress) => {
    try {
      progress.report({ message: `Removing existing forward (if any) for ${saved}...` });
      log(`Attempting to remove existing forward for ${saved}...`);
      try { await removeForward(saved, port); } catch (err) { log(`removeForward error (ignored): ${String(err || '')}`); }

      progress.report({ message: 'Checking ADB devices...' });
      log('Checking ADB devices for saved device...');
      const devices = await listDevices();
      if (!devices.includes(saved)) return vscode.window.showErrorMessage('Saved device not available.');

      progress.report({ message: `Forwarding port ${port}...` });
      log(`Forwarding port ${port} to saved device ${saved}...`);
      await forward(saved, port, port);

      progress.report({ message: 'Connecting to inspector...' });
      log('Connecting to inspector HTTP endpoint...');
      const c = new InspectorClient(`http://127.0.0.1:${port}`, token || undefined);
      const h = await c.health();
      client = c;
      connected = { id: saved, port };
      log(`Reconnected to ${h.package} (allowSchema=${h.allowSchema})`);
      vscode.window.showInformationMessage(`Reconnected to ${h.package}`);
      explorer.refresh();
    } catch (e) {
      log(`reconnect error: ${String(e.message || e)}`);
      vscode.window.showErrorMessage(String(e.message || e));
    }
  });
}

async function disconnect() {
  try {
    if (connected) await removeForward(connected.id, connected.port);
  } catch (_) {}
  client = null; connected = null; panel = null;
  vscode.window.showInformationMessage('SQLite Inspector disconnected.');
}

function refresh() {
  vscode.window.showInformationMessage('Refreshed.');
}

function openSqlConsole() {
  if (!client) { vscode.window.showErrorMessage('Connect first.'); return; }
  if (!panel) panel = new ResultsPanel();
  panel.show();
}

async function runSelection() {
  return runSelectionCommand(() => client);
}

async function toggleDDL() {
  if (!client) { vscode.window.showErrorMessage('Connect first.'); return; }
  try {
    const h = await client.health();
    const next = !h.allowSchema;
    await client.config({ allowSchema: next });
    vscode.window.showInformationMessage(`DDL is now ${next ? 'ON' : 'OFF'}`);
  } catch (e) {
    vscode.window.showErrorMessage(String(e.message || e));
  }
}

function deactivate() {}

module.exports = { activate, deactivate };
