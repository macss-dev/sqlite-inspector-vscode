const http = require('http');

class InspectorClient {
  constructor(baseUrl, token) {
    this.baseUrl = new URL(baseUrl);
    this.token = token;
  }

  _request(method, path, body) {
    return new Promise((resolve, reject) => {
      const url = new URL(path, this.baseUrl);
      const data = body ? Buffer.from(JSON.stringify(body)) : undefined;
      const opts = {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(this.token ? { 'x-debug-token': this.token } : {}),
          ...(data ? { 'Content-Length': data.length } : {})
        }
      };
      const req = http.request(url, opts, res => {
        const chunks = [];
        res.on('data', d => chunks.push(d));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(text ? JSON.parse(text) : {});
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${text}`));
          }
        });
      });
      req.on('error', reject);
      if (data) req.write(data);
      req.end();
    });
  }

  health() { return this._request('GET', '/v1/health'); }
  databases() { return this._request('GET', '/v1/databases'); }
  tables(db, withCount=false) { return this._request('GET', `/v1/tables?db=${encodeURIComponent(db)}&withCount=${withCount?1:0}`); }
  schema(db, table) { return this._request('GET', `/v1/schema?db=${encodeURIComponent(db)}&table=${encodeURIComponent(table)}`); }
  dataVersion(db) { return this._request('GET', `/v1/data-version?db=${encodeURIComponent(db)}`); }

  query(db, sql, params=[], limit=0, offset=0) {
    return this._request('POST', '/v1/query', { db, sql, params, limit, offset });
  }
  exec(db, sql, params=[]) { return this._request('POST', '/v1/exec', { db, sql, params }); }
  config(patch) { return this._request('POST', '/v1/config', patch); }
}

module.exports = { InspectorClient };
