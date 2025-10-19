const { exportCsvInteractive, copyCsvToClipboard } = require('./csv');

async function registerExportCommands(context, getLastResult) {
  context.subscriptions.push(
    require('vscode').commands.registerCommand('sqliteInspector.exportCsv', async () => {
      const last = getLastResult();
      if (!last) return require('vscode').window.showErrorMessage('Run a SELECT first.');
      await exportCsvInteractive(last);
    }),
    require('vscode').commands.registerCommand('sqliteInspector.copyCsv', async () => {
      const last = getLastResult();
      if (!last) return require('vscode').window.showErrorMessage('Run a SELECT first.');
      await copyCsvToClipboard(last);
    })
  );
}

module.exports = { registerExportCommands };
