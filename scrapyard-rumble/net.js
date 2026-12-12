// Scrapyard Rumble - room creation and joining. Direct peer-to-peer first, encrypted MQTT relay as backup
// (shared ../lib/relaypeer.js, same as bumper-brawl and air-hockey).
import { Peer, makeKey } from '../lib/relaypeer.js';
const PREFIX = 'scrapyardrumble-irk-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const opts = () => ({ debug: 0, ...(window.__PEER_OPTS || {}) });
export const cleanName = s => String(s ?? '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 10) || 'Player';

export function hostRoom({ onData, onLeave, onError }) {
  return new Promise((resolve, reject) => {
    let tries = 0; const key = makeKey();
    const open = () => {
      const code = Array.from({ length: 4 }, () => ABC[Math.random() * ABC.length | 0]).join('');
      const peer = new Peer(PREFIX + code, { ...opts(), relayKey: key }); let ready = false;
      const timer = setTimeout(() => { peer.destroy(); reject(new Error('Could not reach the matchmaking server.')); }, 12000);
      peer.on('open', () => { ready = true; clearTimeout(timer); resolve({ code, key, peer, close: () => peer.destroy() }); });
      peer.on('connection', conn => {
        conn.on('data', d => { if (d && typeof d === 'object') onData(conn, d); });
        conn.on('close', () => onLeave(conn)); conn.on('error', () => onLeave(conn));
        conn.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') onLeave(conn); });
      });
      peer.on('disconnected', () => { if (!peer.destroyed) peer.reconnect(); });
      peer.on('error', e => {
        if (!ready) { clearTimeout(timer); peer.destroy(); if (e.type === 'unavailable-id' && tries++ < 4) open(); else reject(new Error('Could not create a room. Check your internet.')); }
        else onError?.(e);
      });
    };
    open();
  });
}
export function joinRoom(code, key, { onData, onClose }) {
  return new Promise((resolve, reject) => {
    const peer = new Peer(undefined, { ...opts(), relayKey: key }); let done = false;
    const fail = msg => { if (done) return; done = true; clearTimeout(timer); peer.destroy(); reject(new Error(msg)); };
    const timer = setTimeout(() => fail(key ? 'Could not connect. Ask the host for a fresh invite link.' : 'Could not connect. Join with the full invite link instead of the code.'), 25000);
    peer.on('error', e => fail(e.type === 'peer-unavailable' ? (key ? 'No room found. Ask the host for a fresh invite link.' : 'Could not connect. Check the code, or join with the full invite link.') : 'Connection problem. Please try again.'));
    peer.on('open', () => {
      const conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
      conn.on('open', () => { done = true; clearTimeout(timer); resolve({ peer, get relay() { return conn.relay; }, send: d => conn.open && conn.send(d), close: () => peer.destroy() }); });
      conn.on('data', d => { if (d && typeof d === 'object') onData(d); });
      conn.on('close', onClose); conn.on('iceStateChanged', s => { if (s === 'failed') onClose(); });
    });
  });
}
