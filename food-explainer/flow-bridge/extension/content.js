const SERVER = 'http://127.0.0.1:5757';
let busy = false;

const sleep = ms => new Promise(r => setTimeout(r, ms));

function promptBox() {
  return document.querySelector('textarea, [contenteditable="true"]');
}

function generateButton() {
  return [...document.querySelectorAll('button')]
    .find(b => /generate|create/i.test(b.innerText) || /generate|create/i.test(b.ariaLabel || ''));
}

function setText(el, text) {
  el.focus();
  if (el.tagName === 'TEXTAREA') {
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    setter.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  } else {
    document.execCommand('selectAll', false, null);
    document.execCommand('insertText', false, text);
  }
}

function currentImages() {
  return [...document.querySelectorAll('img')]
    .filter(i => i.naturalWidth > 400)
    .map(i => i.src);
}

async function toDataUrl(src) {
  const blob = await (await fetch(src)).blob();
  return await new Promise(res => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.readAsDataURL(blob);
  });
}

async function handle(item) {
  const before = new Set(currentImages());
  setText(promptBox(), item.prompt);
  await sleep(600);
  generateButton().click();
  for (let i = 0; i < 90; i++) {
    await sleep(2000);
    const fresh = currentImages().filter(s => !before.has(s));
    if (fresh.length) {
      await sleep(2500);
      const all = currentImages().filter(s => !before.has(s));
      for (let n = 0; n < all.length; n++) {
        const id = all.length > 1 ? `${item.id}-v${n + 1}` : item.id;
        await fetch(`${SERVER}/image`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, data: await toDataUrl(all[n]) })
        });
      }
      return;
    }
  }
}

async function loop() {
  if (busy) return;
  try {
    const item = await (await fetch(`${SERVER}/next`)).json();
    if (item && item.prompt) {
      busy = true;
      await handle(item);
      busy = false;
    }
  } catch (e) {
    busy = false;
  }
}

setInterval(loop, 4000);
