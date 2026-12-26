const fs = require('node:fs');
const path = require('node:path');

function resolveAppId(env, packaged, dir) {
  let id = env.STEAM_APP_ID || env.SteamAppId;
  if (!id && !packaged) {
    const file = path.join(dir, 'steam_appid.txt');
    id = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim() : '480';
  }
  return /^[1-9]\d*$/.test(id) && Number(id) <= 0xffffffff ? Number(id) : null;
}

const validKey = key => typeof key === 'string' && /^bloodline_v3_(autosave|slot_[0-2])$/.test(key);

function readCandidate(raw) {
  if (typeof raw !== 'string' || Buffer.byteLength(raw) > 5 * 1024 * 1024) return null;
  try {
    const s = JSON.parse(raw);
    if (s?.version !== 3 || typeof s.ruler?.name !== 'string' || !Number.isInteger(s.t) ||
        !Array.isArray(s.cities) || s.cities.length !== 40 || !Array.isArray(s.nations) ||
        s.nations.length !== 10 || !Array.isArray(s.heroines) || s.heroines.length !== 10) return null;
    return { raw, time: Number.isSafeInteger(s.savedAt) ? s.savedAt : 0 };
  } catch { return null; }
}

function createSaveMirror(getDir, getCloud) {
  function storage() {
    const cloud = getCloud();
    return cloud?.isEnabledForAccount() && cloud.isEnabledForApp() ? cloud : null;
  }
  function save(key, json) {
    if (!validKey(key) || !readCandidate(json)) return { ok: false };
    const name = key + '.json';
    let disk = false, remote = false;
    try {
      const dir = getDir();
      fs.mkdirSync(dir, { recursive: true });
      const dest = path.join(dir, name);
      fs.writeFileSync(dest + '.tmp', json, 'utf8');
      fs.renameSync(dest + '.tmp', dest);
      disk = true;
    } catch (err) { console.warn('Local mirror unavailable', err.code); }
    try {
      const cloud = storage();
      if (cloud) remote = cloud.writeFile(name, json);
    } catch { console.warn('Steam Cloud write failed', key); }
    return { ok: disk || remote, disk, remote };
  }
  function load(key) {
    if (!validKey(key)) return null;
    const name = key + '.json';
    let disk, remote;
    try { disk = readCandidate(fs.readFileSync(path.join(getDir(), name), 'utf8')); }
    catch (err) { if (err.code !== 'ENOENT') console.warn('Local mirror unreadable', err.code); }
    try {
      const cloud = storage();
      if (cloud?.fileExists(name)) remote = readCandidate(cloud.readFile(name));
    } catch { console.warn('Steam Cloud read failed', key); }
    return (remote && (!disk || remote.time > disk.time) ? remote : disk)?.raw ?? null;
  }
  return { save, load };
}

module.exports = { resolveAppId, createSaveMirror };
