const cp = require('child_process');
const path = require('path');
const fs = require('fs');

function whichAdb() {
  const exe = process.platform === 'win32' ? 'adb.exe' : 'adb';
  const paths = (process.env.PATH || '').split(path.delimiter);
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  if (sdk) paths.unshift(path.join(sdk, 'platform-tools'));
  for (const p of paths) {
    const f = path.join(p, exe);
    if (fs.existsSync(f)) return f;
  }
  throw new Error('ADB not found. Add platform-tools to PATH or set ANDROID_HOME.');
}

function adb(args) {
  const bin = whichAdb();
  return new Promise((resolve, reject) => {
    cp.execFile(bin, args, { timeout: 15000 }, (err, stdout, stderr) => {
      if (err) reject(new Error(stderr || err.message));
      else resolve({ stdout: String(stdout), stderr: String(stderr) });
    });
  });
}

async function listDevices() {
  const { stdout } = await adb(['devices']);
  return stdout.split('\n')
    .filter(l => l.trim().endsWith('device') && !l.includes('List of devices'))
    .map(l => l.split(/\s+/)[0]);
}

async function forward(deviceId, localPort, remotePort) {
  await adb(['-s', deviceId, 'forward', `tcp:${localPort}`, `tcp:${remotePort}`]);
}

async function removeForward(deviceId, localPort) {
  await adb(['-s', deviceId, 'forward', '--remove', `tcp:${localPort}`]);
}

module.exports = { adb, listDevices, forward, removeForward };
