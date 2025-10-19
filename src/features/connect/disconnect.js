const { removeForward } = require('../../platform/adb');
async function disconnectDevice(connected) {
  if (!connected) return;
  try { await removeForward(connected.id, connected.port); } catch (_) {}
}
module.exports = { disconnectDevice };
