// TRAILER – nakładki wstrzykiwane do strony gry: podpis ujęcia (caption) i plansze pełnoekranowe (tytuł, koniec).
// Font m6x11 (natywnie 11 px) tylko w całkowitych wielokrotnościach; logo 90×15 px ×8 = 720×120.
const CSS = `
#tr-cap{position:fixed;left:1066px;top:872px;transform:translate(-50%,0);text-align:center;pointer-events:none;z-index:2147483600;
  font-family:m6x11;color:#f0dcae;white-space:nowrap;opacity:0;transition:opacity .25s,transform .25s}
#tr-cap.on{opacity:1;transform:translate(-50%,-12px)}
#tr-cap b{display:block;font-size:66px;line-height:66px;font-weight:normal;
  text-shadow:4px 0 #120d08,-4px 0 #120d08,0 4px #120d08,0 -4px #120d08,4px 4px #120d08,-4px 4px #120d08,4px -4px #120d08,-4px -4px #120d08,0 8px #000}
#tr-cap i{display:block;margin-top:14px;font-style:normal;font-size:33px;line-height:33px;color:#c2b29b;
  text-shadow:3px 0 #120d08,-3px 0 #120d08,0 3px #120d08,0 -3px #120d08,3px 3px #120d08}
#tr-card{position:fixed;inset:0;z-index:2147483500;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:44px;
  background:#0d0a07 url(assets/ui/bg/bg_brick_wall.png) center/1920px 1080px;image-rendering:pixelated;opacity:0;transition:opacity .35s;font-family:m6x11;color:#f0dcae}
#tr-card::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(13,10,7,.55) 0%,rgba(13,10,7,.92) 75%)}
#tr-card.on{opacity:1}
#tr-card>*{position:relative}
#tr-card img{width:720px;height:120px;image-rendering:pixelated;filter:drop-shadow(0 8px 0 #000)}
#tr-card .t1{font-size:55px;line-height:55px;color:#f0dcae;text-shadow:4px 4px 0 #000}
#tr-card .t2{font-size:33px;line-height:33px;color:#c2b29b;text-shadow:3px 3px 0 #000}
#tr-card .t3{font-size:77px;line-height:77px;color:#f0dcae;text-shadow:5px 5px 0 #000;margin-top:10px}
#tr-card img,#tr-card div{animation:trIn .6s ease-out both}
#tr-card div:nth-of-type(1){animation-delay:.25s}#tr-card div:nth-of-type(2){animation-delay:.5s}#tr-card div:nth-of-type(3){animation-delay:.75s}
@keyframes trIn{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:none}}
`;
const install = `(() => { if (document.getElementById('tr-css')) return 1; const s = document.createElement('style'); s.id = 'tr-css'; s.textContent = ${JSON.stringify(CSS)}; document.head.appendChild(s);
  const c = document.createElement('div'); c.id = 'tr-cap'; document.body.appendChild(c); return 1; })()`;
const caption = (t, sub) => `(() => { const c = document.getElementById('tr-cap'); c.classList.remove('on');
  c.innerHTML = ${JSON.stringify(t ? '<b>' + t + '</b>' + (sub ? '<i>' + sub + '</i>' : '') : '')}; ${t ? "requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('on')));" : ''} return 1; })()`;
const card = html => `(() => { let c = document.getElementById('tr-card'); if (!c) { c = document.createElement('div'); c.id = 'tr-card'; document.body.appendChild(c); }
  ${html ? `c.innerHTML = ${JSON.stringify(html)}; requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('on')));` : "c.classList.remove('on');"} return 1; })()`;
const LOGO = '<img src="assets/ui/logo_grindborn.png" alt="">';
module.exports = { install, caption, card, LOGO };
