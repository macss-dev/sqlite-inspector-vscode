const vscode = require('vscode');
function getCfg(key) { return vscode.workspace.getConfiguration('sqliteInspector').get(key); }
module.exports = { getCfg };
