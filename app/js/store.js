'use strict';
/* Gospel Music Academy: what the lessons and the Vocal Studio share.
   - GuideStore: the browser's file store on this computer. It keeps the sound library you chose (Profile > Sound).
   - Microphone helpers: list the microphones, open one with music settings, and the help text when it cannot be opened. */
const GuideStore = (function () {
  const DB = 'gma-audio', STORE = 'guides';
  function open() { return new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  async function tx(mode, fn) { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(STORE, mode), st = t.objectStore(STORE), q = fn(st); t.oncomplete = () => { db.close(); res(q && q.result); }; t.onerror = () => { db.close(); rej(t.error); }; }); }
  return {
    hold: false,
    async put(id, blob) { return tx('readwrite', st => st.put(blob, id)); },
    async get(id) { return tx('readonly', st => st.get(id)); },
    async del(id) { return tx('readwrite', st => st.delete(id)); }
  };
})();

async function listMics() {
  try { const d = await navigator.mediaDevices.enumerateDevices(); return d.filter(x => x.kind === 'audioinput'); } catch (e) { return []; }
}
function micConstraints(deviceId, stereo) {
  // a stereo request lets us pick input 1 or input 2 of an audio interface ourselves
  const a = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: stereo ? { ideal: 2 } : 1, sampleRate: { ideal: 48000 }, sampleSize: { ideal: 24 }, latency: { ideal: 0.01 } };
  if (deviceId) a.deviceId = { exact: deviceId };
  return { audio: a };
}
async function openMic(deviceId, stereo) {
  try { return await navigator.mediaDevices.getUserMedia(micConstraints(deviceId, stereo)); }
  catch (e) { if (deviceId) return navigator.mediaDevices.getUserMedia(micConstraints(null, stereo)); throw e; }   // the chosen microphone was unplugged: use the default one
}
/* which input of the device is used: auto (what the device gives), 1, 2, or both mixed. An audio interface with two
   inputs can then be used with the microphone in either socket. */
const MIC_CHANNELS = { auto: 'Automatic (recommended)', '1': 'Input 1 (left)', '2': 'Input 2 (right)', mix: 'Both inputs mixed' };
const micChannel = () => (MIC_CHANNELS[S.prefs.micChannel] ? S.prefs.micChannel : 'auto');
const MIC_HELP = 'Check that the microphone is plugged in and chosen above, and in Windows: Settings > Privacy & security > Microphone, turn on "Let desktop apps access your microphone". Also check Settings > System > Sound > Input that the right microphone is selected and its volume is up.';
/* the microphone's delay (seconds) for this microphone and these headphones or speakers: measured by Line up the timing
   (kept for each pair, so an audio interface has its own number), else the last measurement, else the keyboard timing */
const micPair = deviceId => (deviceId || 'default') + '>' + (S.prefs.outId || 'default');
function micLatInfo(deviceId) {
  const by = S.prefs.micLatencyById && S.prefs.micLatencyById[micPair(deviceId)];
  if (by !== undefined) return { ms: by, measured: true, own: true };
  if (S.prefs.micLatencyMs !== undefined) return { ms: S.prefs.micLatencyMs, measured: true, own: false };
  return { ms: S.prefs.latencyMs || 0, measured: false, own: false };
}
const micLat = deviceId => micLatInfo(deviceId).ms / 1000;
