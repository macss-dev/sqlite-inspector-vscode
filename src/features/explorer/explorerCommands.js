const vscode = require('vscode');
const { ResultsPanel } = require('../../features/query/resultsPanel');
const { setLast } = require('../query/lastResultStore');

function registerExplorerCommands(context, getClient, explorer) {
  context.subscriptions.push(
    vscode.commands.registerCommand('sqliteInspector.selectAll', async (node) => {
      const client = getClient();
      if (!client) return vscode.window.showErrorMessage('Connect first.');
      const res = await client.query(node.dbName, `SELECT * FROM "${node.tableName}" LIMIT ${vscode.workspace.getConfiguration('sqliteInspector').get('pageSize')}`, [], 0, 0);
      setLast(res);
      const p = new ResultsPanel();
      p.renderResult(res);
    }),
    vscode.commands.registerCommand('sqliteInspector.countRows', async (node) => {
      const client = getClient();
      if (!client) return vscode.window.showErrorMessage('Connect first.');
      const res = await client.query(node.dbName, `SELECT COUNT(*) AS count FROM "${node.tableName}"`, [], 0, 0);
      const p = new ResultsPanel();
      p.renderResult(res);
    }),
    vscode.commands.registerCommand('sqliteInspector.openSchema', async (node) => {
      const client = getClient();
      if (!client) return vscode.window.showErrorMessage('Connect first.');
      const s = await client.schema(node.dbName, node.tableName);
      const doc = await vscode.workspace.openTextDocument({ language: 'sql', content: s.createSql || '-- (no create sql)' });
      vscode.window.showTextDocument(doc, { preview: false });
    })
  );
}

module.exports = { registerExplorerCommands };
