// Gruppe ohne eigenen Server: ein Geraet ist Gastgeber, die anderen verbinden sich direkt (WebRTC).
// Die Gruppe bleibt nach jedem Spiel bestehen, bis jemand geht oder rausgeworfen wird.
// Mit Internet: Raumnummer (PeerJS vermittelt). Ohne Internet: QR-Codes, die man sich gegenseitig scannt.
'use strict';
const P2P = (() => {
  const LIB = {
    peer: 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js',
    qr: 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js',
    scan: 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js',
  };
  const T = {
    share: ['Zeig diesen QR-Code deinem Freund', 'اعرض رمز QR هذا على صديقك'],
    reply: ['Jetzt zeig diesen Antwort-Code dem Gastgeber', 'الآن اعرض رمز الرد هذا على صاحب الغرفة'],
    scanOffer: ['Scanne den QR-Code vom Gastgeber', 'امسح رمز QR الخاص بصاحب الغرفة'],
    scanAnswer: ['Antwort-Code scannen', 'امسح رمز الرد'],
    paste: ['oder Code hier einfügen', 'أو الصق الرمز هنا'], ok: ['OK', 'موافق'], copy: ['Code kopieren', 'انسخ الرمز'], close: ['Schließen', 'إغلاق'],
    bad: ['Dieser Code passt nicht.', 'هذا الرمز غير صحيح.'],
    nonet: ['Keine Verbindung zum Vermittler. Internet prüfen oder den QR-Code benutzen.', 'تعذر الاتصال بالوسيط. تأكد من الإنترنت أو استخدم رمز QR.'],
    nofile: ['Konnte nicht geladen werden. Öffne die App einmal mit Internet.', 'تعذر التحميل. افتح التطبيق مرة واحدة مع الإنترنت.'],
  };
  const t = k => T[k][lang === 'ar' ? 1 : 0];
  const load = url => new Promise((ok, fail) => {
    if (document.querySelector(`script[data-u="${url}"][data-ok]`)) return ok();
    const s = document.createElement('script'); s.src = url; s.crossOrigin = 'anonymous'; s.dataset.u = url;
    s.onload = () => { s.dataset.ok = 1; ok(); }; s.onerror = () => { s.remove(); fail(); }; document.head.append(s);
  });

  let peer = null, pending = null, link = null, stream = null, session = 0, nextMember = 1;
  // role: null (allein), 'host', 'guest'. list enthaelt alle Mitglieder, beim Gastgeber zusaetzlich die Verbindungen
  const S = { role: null, code: '', qr: false, you: 0, list: [], settings: { mode: 'kristall', theme: -1, together: true } };
  let members = []; // nur Gastgeber: {id, ch, info, ready, pc}
  const changed = () => partyChanged();
  const raw = (ch, o) => { if (ch && ch.isOpen()) ch.send(JSON.stringify(o)); };
  const clean = i => ({
    name: String((i && i.name) || 'Spieler').replace(/[<>&]/g, '').slice(0, 12) || 'Spieler',
    hero: i && Object.hasOwn(SIM.HEROES, i.hero) ? i.hero : 'nele',
    lvl: Number(i && i.lvl) || 1, gad: !!(i && i.gad), hyp: !!(i && i.hyp),
    allwins: (i && typeof i.allwins === 'object' && i.allwins) || {},
  });

  // ----- Gastgeber -----
  function sync() {
    const me = myInfo();
    S.list = [{ id: 0, name: me.name, hero: me.hero, ready: true }, ...members.map(m => ({ id: m.id, name: m.info.name, hero: m.info.hero, ready: m.ready }))];
    for (const m of members) raw(m.ch, { t: 'party', you: m.id, code: S.code, qr: S.qr, list: S.list, settings: S.settings });
    changed();
  }
  function drop(member, reason) {
    const i = members.indexOf(member);
    if (i < 0) return;
    members.splice(i, 1);
    if (member.pc) SIM.onMessage(member.pc, { t: 'leave' }); // im laufenden Spiel uebernimmt ein Bot
    if (reason) raw(member.ch, { t: reason });
    setTimeout(() => member.ch.close(), 300);
    sync();
  }
  function accept(ch) {
    let member = null;
    ch.onData = text => {
      let m; try { m = JSON.parse(text); } catch { return; }
      if (!m) return;
      if (m.t === 'hello' && !member) {
        if (members.length >= 7) { raw(ch, { t: 'full' }); return; }
        member = { id: nextMember++, ch, info: clean(m.info), ready: false, pc: null };
        members.push(member); sync();
      } else if (!member || !members.includes(member)) return;
      else if (m.t === 'me') { member.info = clean(m.info); sync(); }
      else if (m.t === 'ready') { member.ready = !!m.ready; sync(); }
      else if (m.t === 'bye') drop(member);
      else if (m.t === 'game' && member.pc && m.m && m.m.t !== 'join') SIM.onMessage(member.pc, m.m);
    };
    ch.onClose = () => { if (member) drop(member); };
  }
  function create(qr) {
    leave();
    S.role = 'host'; S.qr = qr; S.you = 0;
    S.code = qr ? '' : String(1000 + Math.floor(Math.random() * 9000));
    sync();
    if (qr) hostQR(); else announce(S.code);
  }
  function kick(id) { const m = members.find(x => x.id === id); if (m) drop(m, 'kicked'); }
  function setting(key, value) { S.settings[key] = value; sync(); }
  const limit = mode => (mode === 'boss' ? 3 : mode === 'showdown' || mode === 'duo' ? 8 : 6);
  const allReady = () => members.length > 0 && members.every(m => m.ready);
  // Spiel mit der ganzen Gruppe starten, freie Plaetze bekommen Bots
  function start() {
    const st = S.settings;
    if (!allReady() || members.length + 1 > limit(st.mode)) return false;
    closeBox(); stopQR();
    if (offline) SIM.onMessage(local, { t: 'leave' });
    offline = true;
    const me = myInfo();
    SIM.onMessage(local, { t: 'join', how: 'create', mode: st.mode, theme: st.theme, together: st.together, max: limit(st.mode), ...me });
    const code = local.room.code;
    for (const m of members) {
      m.ready = false;
      m.pc = { room: null, player: null, send: o => { if (o.t !== 'lobby') raw(m.ch, { t: 'game', m: o }); } };
      SIM.onMessage(m.pc, { t: 'join', how: 'join', room: code, ...m.info });
    }
    sync();
    SIM.onMessage(local, { t: 'go' });
    return true;
  }
  // Gastgeber bricht das laufende Spiel fuer alle ab
  function abort() {
    for (const m of members) { if (m.pc) SIM.onMessage(m.pc, { t: 'leave' }); m.pc = null; raw(m.ch, { t: 'abort' }); }
    SIM.onMessage(local, { t: 'leave' });
    sync();
  }

  // ----- Gast -----
  function attach(ch) {
    const mine = session;
    link = ch; S.role = 'guest'; S.list = []; changed();
    ch.onData = text => {
      const m = JSON.parse(text);
      if (m.t === 'party') {
        const first = !S.list.length;
        Object.assign(S, { you: m.you, code: m.code, qr: m.qr, list: m.list, settings: m.settings });
        closeBox(); changed(); if (first) partyJoined();
      } else if (m.t === 'game') onMsg(m.m);
      else if (m.t === 'abort') matchAborted();
      else if (m.t === 'kicked' || m.t === 'disband' || m.t === 'full') gone(m.t);
    };
    ch.onClose = () => { if (mine === session) gone('lost'); };
    raw(ch, { t: 'hello', info: myInfo() });
  }
  function gone(reason) { if (!S.role) return; reset(); partyGone(reason); }
  const me = () => S.list.find(x => x.id === S.you);
  function toggleReady() { const m = me(); if (S.role === 'guest' && m) raw(link, { t: 'ready', ready: !m.ready }); }
  // eigene Figur oder Name geaendert
  function update() { if (S.role === 'host') sync(); else if (S.role === 'guest') raw(link, { t: 'me', info: myInfo() }); }
  const send = o => raw(link, { t: 'game', m: o });

  function reset() {
    session++;
    const old = [link, ...members.map(m => m.ch)], oldPeer = peer;
    link = null; members = []; peer = null;
    Object.assign(S, { role: null, code: '', qr: false, you: 0, list: [] });
    stopQR();
    setTimeout(() => { for (const c of old) if (c) c.close(); if (oldPeer) oldPeer.destroy(); }, 300);
    changed();
  }
  // Gruppe verlassen: Gast geht allein, Gastgeber loest sie auf
  function leave() {
    if (!S.role) return reset();
    if (S.role === 'guest') raw(link, { t: 'bye' });
    else { if (local.room && local.room.code) abort(); for (const m of members) raw(m.ch, { t: 'disband' }); }
    reset();
  }

  // ----- Raumnummer ueber PeerJS -----
  const fromPeer = c => {
    const ch = { isOpen: () => c.open, send: s => c.send(s), close: () => c.close() };
    c.on('data', d => ch.onData && ch.onData(d)); c.on('close', () => ch.onClose && ch.onClose());
    return ch;
  };
  async function announce(code) {
    const mine = session;
    try { await load(LIB.peer); } catch { return alert(t('nofile')); }
    if (mine !== session) return;
    peer = new Peer('mabrawl-raum-' + code);
    peer.on('connection', c => c.on('open', () => accept(fromPeer(c))));
    peer.on('error', () => alert(t('nonet')));
  }
  async function joinNumber(code) {
    leave(); const mine = session;
    try { await load(LIB.peer); } catch { return alert(t('nofile')); }
    if (mine !== session) return;
    peer = new Peer();
    peer.on('error', e => alert(e.type === 'peer-unavailable' ? tr('noroom') : t('nonet')));
    peer.on('open', () => {
      const c = peer.connect('mabrawl-raum-' + code, { reliable: true, serialization: 'json' });
      c.on('open', () => attach(fromPeer(c)));
    });
  }

  // ----- QR: nur das Noetige aus der Verbindungsbeschreibung, damit der Code klein bleibt -----
  function pack(desc) {
    const get = re => (desc.sdp.match(re) || [])[1];
    const cands = [...desc.sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)].slice(0, 6).map(m => m[1] + ' ' + m[2]);
    return ['MB', desc.type[0], get(/a=ice-ufrag:(\S+)/), get(/a=ice-pwd:(\S+)/), get(/a=fingerprint:sha-256 (\S+)/).replace(/:/g, ''), cands.join(';')].join('|');
  }
  function unpack(code, type) {
    const [tag, kind, ufrag, pwd, fp, cands] = String(code).trim().split('|');
    if (tag !== 'MB' || kind !== type[0] || !cands) throw new Error('code');
    const lines = ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', 'a=mid:0',
      'a=ice-ufrag:' + ufrag, 'a=ice-pwd:' + pwd, 'a=fingerprint:sha-256 ' + fp.match(/../g).join(':'), 'a=setup:' + (type === 'offer' ? 'actpass' : 'active'), 'a=sctp-port:5000',
      ...cands.split(';').map((c, i) => { const [ip, port] = c.split(' '); return `a=candidate:${i + 1} 1 udp ${2113937151 - i} ${ip} ${port} typ host`; })];
    return { type, sdp: lines.join('\r\n') + '\r\n' };
  }
  const gathered = pc => new Promise(ok => {
    if (pc.iceGatheringState === 'complete') return ok();
    pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && ok());
    setTimeout(ok, 2500);
  });
  const fromRTC = (pc, dc) => {
    const ch = { isOpen: () => dc.readyState === 'open', send: s => dc.send(s), close: () => pc.close() };
    dc.onmessage = e => ch.onData && ch.onData(e.data); dc.onclose = () => ch.onClose && ch.onClose();
    return ch;
  };
  // Kamera-Erlaubnis vorab: erst dann nennt der Browser die echte Adresse im Hotspot
  async function camera() {
    try { if (!stream) stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch { stream = null; }
    return stream;
  }
  function stopCamera() { if (stream) stream.getTracks().forEach(x => x.stop()); stream = null; }

  // ----- Fenster fuer QR-Code und Kamera -----
  function box() {
    let b = $('qrbox');
    if (!b) { b = document.createElement('div'); b.id = 'qrbox'; document.body.append(b); }
    b.dir = lang === 'ar' ? 'rtl' : 'ltr'; b.innerHTML = ''; b.style.display = 'flex';
    return b;
  }
  function closeBox() { const b = $('qrbox'); if (b) b.style.display = 'none'; stopCamera(); }
  const el = (tag, props, parent) => { const e = Object.assign(document.createElement(tag), props); parent.append(e); return e; };
  async function showCode(title, code, next) {
    try { await load(LIB.qr); } catch {}
    const b = box(); el('h2', { textContent: title }, b);
    if (window.qrcode) { const q = qrcode(0, 'L'); q.addData(code); q.make(); el('img', { src: q.createDataURL(5, 10), alt: 'QR' }, b); }
    const row = el('div', { className: 'row' }, b);
    el('button', { className: 'small', textContent: t('copy'), onclick: () => navigator.clipboard?.writeText(code) }, row);
    if (next) el('button', { className: 'small', textContent: t('scanAnswer'), onclick: next }, row);
    el('button', { className: 'small', textContent: t('close'), onclick: closeBox }, row);
    el('textarea', { value: code, readOnly: true, id: 'mycode' }, b);
  }
  async function readCode(title, done) {
    const b = box(); el('h2', { textContent: title }, b);
    const video = el('video', { muted: true, playsInline: true }, b);
    const area = el('textarea', { placeholder: t('paste'), id: 'theircode' }, b);
    const row = el('div', { className: 'row' }, b);
    let finished = false;
    const finish = code => { if (finished) return; finished = true; stopCamera(); done(code); };
    el('button', { className: 'small', textContent: t('ok'), onclick: () => area.value && finish(area.value) }, row);
    el('button', { className: 'small', textContent: t('close'), onclick: () => { finished = true; closeBox(); } }, row);
    try { await load(LIB.scan); } catch { return; }
    if (!(await camera()) || finished) return;
    video.srcObject = stream; await video.play().catch(() => {});
    const cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true });
    (function look() {
      if (finished || !stream || !video.isConnected) return;
      if (video.videoWidth) {
        cv.width = video.videoWidth; cv.height = video.videoHeight; c.drawImage(video, 0, 0);
        const hit = jsQR(c.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height);
        if (hit && hit.data.startsWith('MB|')) return finish(hit.data);
      }
      setTimeout(look, 150);
    })();
  }

  async function hostQR() {
    const mine = session;
    stopQR();
    await camera();
    const pc = new RTCPeerConnection({ iceServers: [] }), dc = pc.createDataChannel('mabrawl');
    pending = pc;
    dc.onopen = () => { if (mine !== session) return; accept(fromRTC(pc, dc)); pending = null; closeBox(); };
    await pc.setLocalDescription(await pc.createOffer()); await gathered(pc);
    stopCamera();
    const offer = pack(pc.localDescription);
    const scanAnswer = () => readCode(t('scanAnswer'), async code => {
      try { await pc.setRemoteDescription(unpack(code, 'answer')); closeBox(); }
      catch { alert(t('bad')); showCode(t('share'), offer, scanAnswer); }
    });
    showCode(t('share'), offer, scanAnswer);
  }
  async function joinQR() {
    leave(); const mine = session;
    await camera();
    readCode(t('scanOffer'), async code => {
      if (mine !== session) return;
      const pc = new RTCPeerConnection({ iceServers: [] });
      pending = pc;
      pc.ondatachannel = e => { const dc = e.channel, go = () => { pending = null; attach(fromRTC(pc, dc)); }; if (dc.readyState === 'open') go(); else dc.onopen = go; };
      try {
        await pc.setRemoteDescription(unpack(code, 'offer'));
        await camera(); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); stopCamera();
      } catch { closeBox(); return alert(t('bad')); }
      showCode(t('reply'), pack(pc.localDescription));
    });
  }
  // offene, noch nicht verbundene Einladung verwerfen
  function stopQR() { if (pending) pending.close(); pending = null; closeBox(); }
  return { S, create, kick, setting, start, abort, leave, toggleReady, update, send, joinNumber, joinQR, hostQR, stopQR, allReady, limit, pack, unpack };
})();
