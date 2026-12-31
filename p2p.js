// Mit Freund spielen ohne eigenen Server: ein Geraet ist Gastgeber, die anderen verbinden sich direkt (WebRTC).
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

  let peer = null, links = [], pending = null, guestLink = null, stream = null, session = 0;

  // ----- Gastgeber: jede Verbindung ist fuer die Spiellogik ein weiterer Spieler -----
  function accept(channel) {
    const player = { room: null, player: null, send: o => { if (channel.isOpen()) channel.send(JSON.stringify(o)); } };
    channel.onData = text => {
      let m; try { m = JSON.parse(text); } catch { return; }
      if (!m) return;
      if (m.t === 'join') { if (!local.room) return player.send({ t: 'error', code: 'noroom' }); m.how = 'join'; m.room = local.room.code; }
      SIM.onMessage(player, m);
    };
    channel.onClose = () => SIM.onMessage(player, { t: 'leave' });
    links.push(channel);
  }
  // ----- Gast -----
  function attach(channel, joinMsg) {
    const mine = session;
    guestLink = channel;
    channel.onData = text => { const m = JSON.parse(text); if (m.t === 'lobby') closeBox(); onMsg(m); };
    channel.onClose = () => { if (mine !== session) return; if (G || inLobby) { G = null; inLobby = false; show('menu'); menuStats(); alert(tr('lost')); } };
    channel.send(JSON.stringify(joinMsg));
  }
  const send = o => { if (guestLink && guestLink.isOpen()) guestLink.send(JSON.stringify(o)); };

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
  async function joinNumber(code, joinMsg) {
    stop(); const mine = session;
    try { await load(LIB.peer); } catch { return alert(t('nofile')); }
    if (mine !== session) return;
    peer = new Peer();
    peer.on('error', e => { inLobby = false; alert(e.type === 'peer-unavailable' ? tr('noroom') : t('nonet')); });
    peer.on('open', () => {
      const c = peer.connect('mabrawl-raum-' + code, { reliable: true, serialization: 'json' });
      c.on('open', () => attach(fromPeer(c), joinMsg));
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
  async function joinQR(joinMsg) {
    stop(); const mine = session;
    await camera();
    readCode(t('scanOffer'), async code => {
      if (mine !== session) return;
      const pc = new RTCPeerConnection({ iceServers: [] });
      pending = pc;
      pc.ondatachannel = e => { const dc = e.channel, go = () => attach(fromRTC(pc, dc), joinMsg); if (dc.readyState === 'open') go(); else dc.onopen = go; };
      try {
        await pc.setRemoteDescription(unpack(code, 'offer'));
        await camera(); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); stopCamera();
      } catch { closeBox(); return alert(t('bad')); }
      inLobby = true;
      showCode(t('reply'), pack(pc.localDescription));
    });
  }
  // offene, noch nicht verbundene Einladung verwerfen
  function stopQR() { if (pending) pending.close(); pending = null; closeBox(); }
  function stop() {
    session++;
    for (const l of links) l.close();
    if (guestLink) guestLink.close();
    if (pending) pending.close();
    if (peer) peer.destroy();
    peer = guestLink = pending = null; links = [];
    closeBox();
  }
  return { announce, joinNumber, hostQR, joinQR, send, stop, stopQR, get hosting() { return !!local.room?.code; }, pack, unpack };
})();
