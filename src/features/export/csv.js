const vscode = require('vscode');
const fs = require('fs');

function toCsv(columns, rows, options = { sep: ',', eol: '\n' }) {
  const sep = options.sep || ',';
  const eol = options.eol || '\n';
  const q = (s) => {
    const t = String(s ?? '');
    // escapa " con ""
    const needQuote = /[",\n\r\t]/.test(t);
    const escaped = t.replace(/"/g, '""');
    return needQuote ? `"${escaped}"` : escaped;
  };
  const header = columns.map(q).join(sep);
  const body = rows.map(r => r.map(cell => {
    if (cell && typeof cell === 'object' && cell.__blob__) return `[BLOB ${cell.length}B]`;
    return q(cell);
  }).join(sep)).join(eol);
  return header + eol + body + eol;
}

async function exportCsvInteractive(result) {
  if (!result || !Array.isArray(result.columns)) {
    return vscode.window.showErrorMessage('No result to export.');
  }
  const uri = await vscode.window.showSaveDialog({ filters: { 'CSV': ['csv'] }, defaultUri: vscode.Uri.file('result.csv') });
  if (!uri) return;
  const csv = toCsv(result.columns, result.rows || []);
  await fs.promises.writeFile(uri.fsPath, csv, 'utf8');
  vscode.window.showInformationMessage(`Saved CSV → ${uri.fsPath}`);
}

async function copyCsvToClipboard(result) {
  if (!result || !Array.isArray(result.columns)) {
    return vscode.window.showErrorMessage('No result to copy.');
  }
  const csv = toCsv(result.columns, result.rows || []);
  await vscode.env.clipboard.writeText(csv);
  vscode.window.showInformationMessage('CSV copied to clipboard.');
}

module.exports = { toCsv, exportCsvInteractive, copyCsvToClipboard };
