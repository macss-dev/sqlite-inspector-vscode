# Changelog

All notable changes to this project will be documented in this file.

The format loosely follows [Keep a Changelog](https://keepachangelog.com/)
and the project adheres to [Semantic Versioning](https://semver.org/).

## [0.0.2] - 2025-10-19
### Changed
- fix link to github repository

## [0.0.1] - 2025-10-19
### Added
- **Initial public release** of the VS Code extension **SQLite Inspector**.
- Connect to on-device databases through the companion Dart package [`sqlite_inspector`](https://pub.dev/packages/sqlite_inspector).
- ADB device discovery and port forwarding (`7111` by default).
- Explorer view for databases → tables → columns.
- SQL console (`Ctrl + Enter`) to run queries directly from VS Code.
- Results panel with tabular view and sticky headers.
- CSV export and clipboard copy.
- Safe defaults: loopback-only connection, DDL disabled by default, optional `x-debug-token` header.
- Configurable settings:
  - `sqliteInspector.port`
  - `sqliteInspector.token`
  - `sqliteInspector.pageSize`
  - `sqliteInspector.autoRefresh`

### Notes
- Requires the Dart package **sqlite_inspector ≥ 0.0.1** running inside a debug build of your Flutter app.
- This release targets Android (debug) via `adb forward`; upcoming versions will add desktop / iOS support.
