const vscode = require('vscode');

class ExplorerProvider {
  constructor(clientGetter) { // clientGetter(): InspectorClient | null
    this.clientGetter = clientGetter;
    this._emitter = new vscode.EventEmitter();
    this.onDidChangeTreeData = this._emitter.event;
  }
  refresh() { this._emitter.fire(); }

  getTreeItem(el) { return el; }

  async getChildren(el) {
    const client = this.clientGetter();
    if (!client) return [];
    if (!el) {
      const dbs = await client.databases();
      return dbs.map(d => new DbNode(d.name, d.path));
    }
    if (el.contextValue === 'db') {
      const res = await client.tables(el.dbName, false);
      return res.tables.map(t => new TableNode(el.dbName, t.name, t.type));
    }
    if (el.contextValue === 'table') {
      const s = await client.schema(el.dbName, el.tableName);
      return s.columns.map(c => new ColumnNode(c.name, c.type, c.pk === 1));
    }
    return [];
  }
}

class DbNode extends vscode.TreeItem {
  constructor(name, path) {
    super(name, vscode.TreeItemCollapsibleState.Collapsed);
    this.contextValue = 'db';
    this.dbName = name;
    this.description = path;
    this.iconPath = new vscode.ThemeIcon('database');
  }
}
class TableNode extends vscode.TreeItem {
  constructor(dbName, tableName, kind) {
    super(tableName, vscode.TreeItemCollapsibleState.None);
    this.contextValue = 'table';
    this.dbName = dbName;
    this.tableName = tableName;
    this.description = kind;
    this.iconPath = new vscode.ThemeIcon(kind === 'view' ? 'eye' : 'table');
    this.command = {
      command: 'sqliteInspector.selectAll',
      title: 'SELECT *',
      arguments: [this]
    };
  }
}
class ColumnNode extends vscode.TreeItem {
  constructor(name, type, pk) {
    super(name, vscode.TreeItemCollapsibleState.None);
    this.contextValue = 'column';
    this.description = type + (pk ? ' (PK)' : '');
    this.iconPath = new vscode.ThemeIcon(pk ? 'key' : 'symbol-field');
  }
}

module.exports = { ExplorerProvider };
