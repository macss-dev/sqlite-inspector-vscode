const vscode = require('vscode');
const { ResultsPanel } = require('./resultsPanel');
const { setLast } = require('./lastResultStore');

async function runSelectionCommand(getClient) {
  const client = getClient();
  if (!client) { vscode.window.showErrorMessage('Connect first.'); return; }
  const ed = vscode.window.activeTextEditor;
  if (!ed) { vscode.window.showErrorMessage('Open a SQL editor.'); return; }
  const sql = ed.document.getText(ed.selection.isEmpty ? undefined : ed.selection).trim();
  if (!sql) { vscode.window.showErrorMessage('Nothing selected.'); return; }

  // pick DB
  const dbs = await client.databases();
  const dbPick = await vscode.window.showQuickPick(dbs.map(d => d.name), { title: 'Pick database' });
  if (!dbPick) return;

  try {
    const isSelect = /^\s*(WITH|SELECT|PRAGMA|EXPLAIN)/i.test(sql);
    if (isSelect) {
      const res = await client.query(dbPick, sql, [], 0, 0);
      setLast(res);
      const panel = new ResultsPanel();
      panel.renderResult(res);
    } else {
      const out = await client.exec(dbPick, sql, []);
      vscode.window.showInformationMessage(`OK, changes=${out.changes}`);
    }
  } catch (e) {
    vscode.window.showErrorMessage(String(e.message || e));
  }
}

module.exports = { runSelectionCommand };
