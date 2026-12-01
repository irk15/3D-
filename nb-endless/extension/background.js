// Owns the prompt queue (so the studio page and the Flow tab never race) and sends trusted keyboard/mouse input via the debugger API.
let lock = Promise.resolve();
const withLock = fn => { const p = lock.then(fn); lock = p.catch(() => {}); return p; };
const get = () => new Promise(r => chrome.storage.local.get({ nbQueue: [], nbDone: 0, nbHist: [] }, r));
const set = o => new Promise(r => chrome.storage.local.set(o, r));

const attached = new Set();
const dbg = (tabId, method, params = {}) => new Promise((res, rej) =>
  chrome.debugger.sendCommand({ tabId }, method, params, r => chrome.runtime.lastError ? rej(new Error(chrome.runtime.lastError.message)) : res(r)));
chrome.debugger.onDetach.addListener(s => attached.delete(s.tabId));
chrome.tabs.onRemoved.addListener(id => attached.delete(id));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const KEYS = {
  Enter: { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' },
  Backspace: { key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 }
};

async function cdp(tabId, m) {
  if (m.op === 'attach') {
    if (!attached.has(tabId)) {
      await new Promise((res, rej) => chrome.debugger.attach({ tabId }, '1.3', () => chrome.runtime.lastError ? rej(new Error(chrome.runtime.lastError.message)) : res()));
      attached.add(tabId);
    }
    return { ok: true };
  }
  if (m.op === 'detach') {
    if (attached.has(tabId)) { await new Promise(r => chrome.debugger.detach({ tabId }, () => r())); attached.delete(tabId); }
    return { ok: true };
  }
  if (!attached.has(tabId)) return { ok: false, error: 'not attached' };
  if (m.op === 'click') {
    const { x, y } = m;
    await dbg(tabId, 'Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await dbg(tabId, 'Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
    await sleep(70);
    await dbg(tabId, 'Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
    return { ok: true };
  }
  if (m.op === 'wipe') {   // Ctrl+A, Backspace
    await dbg(tabId, 'Input.dispatchKeyEvent', { type: 'rawKeyDown', modifiers: 2, key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, commands: ['selectAll'] });
    await dbg(tabId, 'Input.dispatchKeyEvent', { type: 'keyUp', modifiers: 2, key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65 });
    await sleep(120);
    await dbg(tabId, 'Input.dispatchKeyEvent', Object.assign({ type: 'rawKeyDown', commands: ['deleteBackward'] }, KEYS.Backspace));
    await dbg(tabId, 'Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, KEYS.Backspace));
    return { ok: true };
  }
  if (m.op === 'type') { await dbg(tabId, 'Input.insertText', { text: m.text }); return { ok: true }; }
  if (m.op === 'enter') {
    await dbg(tabId, 'Input.dispatchKeyEvent', Object.assign({ type: 'keyDown' }, KEYS.Enter));
    await dbg(tabId, 'Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, KEYS.Enter));
    return { ok: true };
  }
  return { ok: false, error: 'unknown op' };
}

chrome.runtime.onMessage.addListener((msg, sender, send) => {
  if (msg.type === 'cdp') { cdp(sender.tab && sender.tab.id, msg).then(send, e => send({ ok: false, error: String(e.message || e) })); return true; }
  withLock(async () => {
    const { nbQueue, nbDone, nbHist } = await get();
    switch (msg.type) {
      case 'push': {
        const add = (msg.prompts || []).map(s => String(s).trim()).filter(Boolean);
        const q = msg.replace ? add : nbQueue.concat(add);
        await set({ nbQueue: q });
        return { ok: true, count: add.length, queued: q.length };
      }
      case 'pop': {
        if (!nbQueue.length) return { ok: true, prompt: null, queued: 0 };
        const prompt = nbQueue[0];
        await set({ nbQueue: nbQueue.slice(1), nbDone: nbDone + 1, nbHist: nbHist.concat(prompt).slice(-300) });
        return { ok: true, prompt, queued: nbQueue.length - 1 };
      }
      case 'requeue':
        await set({ nbQueue: [msg.prompt].concat(nbQueue), nbDone: Math.max(0, nbDone - 1), nbHist: nbHist.slice(0, -1) });
        return { ok: true };
      case 'recycle':   // loop mode: queue is empty, play the sent prompts again
        if (!nbHist.length) return { ok: true, queued: 0 };
        await set({ nbQueue: nbHist.slice(), nbHist: [] });
        return { ok: true, queued: nbHist.length };
      case 'clear': await set({ nbQueue: [], nbHist: [] }); return { ok: true, queued: 0 };
      case 'status': return { ok: true, queued: nbQueue.length, done: nbDone };
      case 'resetDone': await set({ nbDone: 0 }); return { ok: true };
    }
    return { ok: false };
  }).then(send, e => send({ ok: false, error: String(e) }));
  return true;
});
