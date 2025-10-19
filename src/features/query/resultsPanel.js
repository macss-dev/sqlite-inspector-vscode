const vscode = require('vscode');

class ResultsPanel {
  constructor() { this.panel = null; }

  show() {
    if (this.panel) { this.panel.reveal(); return; }
    this.panel = vscode.window.createWebviewPanel(
      'sqliteResults',
      'SQLite Results',
      vscode.ViewColumn.Beside,
      { enableScripts: true }
    );
    this.panel.onDidDispose(() => this.panel = null);
    this.panel.webview.html = this._html('<em>Run a SELECT to see results</em>');
  }

  renderResult(result) {
    if (!this.panel) this.show();
    const cols = result.columns || [];
    const rows = result.rows || [];
    const header = `<tr>${cols.map(c => `<th>${escapeHtml(c)}</th>`).join('')}</tr>`;
    const body = rows.map(r => `<tr>${r.map(cell => `<td>${escapeHtml(formatCell(cell))}</td>`).join('')}</tr>`).join('');
    const table = `<table><thead>${header}</thead><tbody>${body}</tbody></table>`;
    if (this.panel) this.panel.webview.html = this._html(table);
  }

  _html(content) {
    return `<!doctype html>
<html><head><meta charset="utf-8">
<style>
body{font-family:var(--vscode-font-family);font-size:12px;margin:0;padding:8px}
table{border-collapse:collapse;width:100%}
th,td{border:1px solid var(--vscode-editorWidget-border);padding:4px 6px;vertical-align:top}
thead{position:sticky;top:0;background:var(--vscode-editorWidget-background)}
td{white-space:nowrap;max-width:480px;overflow:hidden;text-overflow:ellipsis}
</style></head>
<body>${content}</body></html>`;
  }
}

function escapeHtml(s) {
  const str = String(s ?? '');
  return str.replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

function formatCell(v) {
  if (v && typeof v === 'object' && v.__blob__) return `[BLOB ${v.length}B]`;
  return v == null ? 'NULL' : String(v);
}

module.exports = { ResultsPanel };
