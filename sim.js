// Spiellogik auf dem Geraet (gleich wie im Server), fuer das Spielen ohne Internet
window.SIM = (function () {
'use strict';
const TICK = 1 / 30;
const R = 0.4; // Spielerradius in Kacheln

// Eigene Mabrawl-Kaempfer: Werte, Aussehen und Texte [Deutsch, Arabisch]
const H = (name, hp, speed, range, reload, dmg, color, gadget, atk, sup, look, desc, supText) => ({ name, hp, speed, range, reload, dmg, color, gadget, atk, super: sup, look, desc, supText });
const HEROES = {
  nele:    H('Nagel-Nele', 3600, 3.6, 8.5, 1.5, 420, '#e8833a', 'sprint', 'salvo', 'storm', ['#f3c29a','helmet','#ffd23f','gun'], ['4er-Nagelsalve','رشقة من 4 مسامير'], ['Nagelsturm, bricht Wände','عاصفة مسامير تكسر الجدران']),
  brocken: H('Brocken', 6800, 3.9, 2.6, 0.8, 460, '#8d8fa3', 'shield', 'punch', 'leap', ['#e8b48c','band','#c0392b','fists'], ['Starke Fäuste im Nahkampf','لكمات قوية عن قرب'], ['Bebensprung über Wände','قفزة زلزالية فوق الجدران']),
  pepper:  H('Pepper', 4800, 3.6, 6.0, 1.6, 360, '#d8435a', 'heal', 'spread', 'blast', ['#f3c29a','puff','#e0362c','barrel'], ['Breiter Pfefferschuss','طلقة فلفل واسعة'], ['Riesenstreuung mit Rückstoss','انفجار واسع يدفع الأعداء']),
  tueftel: H('Tüftel', 3400, 3.4, 7.5, 2.0, 950, '#3f9fd8', 'ammo', 'bomb', 'turret', ['#f3c29a','goggles','#7fe8ff','ball'], ['Bomben über Wände','قنابل فوق الجدران'], ['Stellt einen Geschützturm auf','ينصب برج مدفع']),
  ulla:    H('Eule Ulla', 3000, 3.4, 11, 1.9, 800, '#8a5cd6', 'sprint', 'arrow', 'feather', ['#c9a8f0','ears','#8a5cd6','bow'], ['Mehr Schaden auf Distanz','ضرر أكبر من بعيد'], ['Bremsende Riesenfeder','ريشة ضخمة تبطئ']),
  moos:    H('Doktor Moos', 4000, 3.6, 7.5, 1.3, 700, '#45b56b', 'heal', 'medic', 'garden', ['#b8e0a0','leaves','#3fae5c','staff'], ['Schüsse heilen Freunde','طلقاته تعالج الأصدقاء'], ['Heilgarten','حديقة الشفاء']),
  rocco:   H('Rocco Rückwurf', 4200, 3.6, 6.5, 1.6, 520, '#c9772b', 'sprint', 'boomerang', 'ringthrow', ['#d9a06c','band','#2c7a7b','bow'], ['Bumerang trifft hin und zurück','بوميرانغ يضرب ذهاباً وإياباً'], ['Bumerangs in alle Richtungen','بوميرانغات في كل الاتجاهات']),
  zisch:   H('Zisch', 3300, 3.6, 7.5, 1.5, 640, '#e6c419', 'ammo', 'chain', 'stunnova', ['#ffe9b0','spikes','#ffe14a','staff'], ['Blitz springt zum nächsten Gegner','البرق يقفز إلى العدو التالي'], ['Schockwelle betäubt','موجة صاعقة تشل الحركة']),
  frosti:  H('Frosti', 3900, 3.4, 7.0, 1.7, 390, '#69bde8', 'shield', 'snow', 'freeze', ['#e8f6ff','puff','#ffffff','ball'], ['Schneebälle bremsen','كرات ثلج تبطئ'], ['Friert Gegner ringsum ein','يجمد الأعداء من حوله']),
  hanne:   H('Haken-Hanne', 5600, 3.6, 3.2, 1.1, 520, '#a0522d', 'heal', 'sweep', 'hook', ['#e8b48c','helmet','#666666','staff'], ['Weiter Ankerschwung','ضربة مرساة واسعة'], ['Zieht einen Gegner heran','يسحب العدو إليه']),
  flitz:   H('Flitz', 3500, 4.4, 4.0, 1.0, 380, '#22c1a5', 'sprint', 'daggers', 'dash', ['#f3c29a','spikes','#ff5fa2','gun'], ['Sehr schnelle Dolche','خناجر سريعة جداً'], ['Sturmangriff durch Gegner','اندفاع خاطف عبر الأعداء']),
  nox:     H('Nox', 3200, 3.9, 7.0, 1.5, 450, '#4b3f8f', 'ammo', 'stars', 'vanish', ['#b9a7d9','hood','#2a2255','ball'], ['3 Wurfsterne im Fächer','3 نجوم رمي على شكل مروحة'], ['Wird unsichtbar und schneller','يختفي ويصبح أسرع']),
  karl:    H('Kanonen-Karl', 3800, 3.2, 8.0, 2.2, 800, '#6b7280', 'shield', 'cluster', 'meteor', ['#e8b48c','helmet','#374151','barrel'], ['Kugel zerspringt in Splitter','قذيفة تتشظى'], ['Kugelregen','مطر من القذائف']),
  bibi:    H('Imkerin Ivy', 3600, 3.6, 7.0, 1.6, 300, '#f2b705', 'heal', 'sting', 'drone', ['#f3c29a','leaves','#f2b705','staff'], ['Giftige Stacheln','إبر سامة'], ['Ruft eine Kampfbiene','تستدعي نحلة مقاتلة']),
  mauri:   H('Maurer Mo', 5000, 3.4, 5.5, 1.6, 850, '#b45309', 'shield', 'brick', 'fortress', ['#d9a06c','helmet','#f97316','fists'], ['Schwerer Ziegelwurf','رمية طوب ثقيلة'], ['Baut eine Mauer','يبني جداراً']),
  vex:     H('Vampira Vex', 3700, 3.7, 7.0, 1.5, 560, '#9f1239', 'sprint', 'bats', 'swarm', ['#e9d5ff','hood','#4c0519','ball'], ['Fledermäuse saugen Leben','خفافيش تمتص الصحة'], ['Großer Fledermausschwarm','سرب خفافيش كبير']),
  mimi:    H('Minen-Mimi', 3500, 3.6, 7.0, 1.8, 850, '#65a30d', 'ammo', 'bomb', 'mines', ['#f3c29a','goggles','#facc15','ball'], ['Bomben über Wände','قنابل فوق الجدران'], ['Legt versteckte Minen','تزرع ألغاماً']),
  waldo:   H('Wellen-Waldo', 4600, 3.5, 6.5, 1.6, 620, '#0e7490', 'shield', 'wave', 'tsunami', ['#d9a06c','band','#e0f2fe','staff'], ['Welle wird immer breiter','موجة تتسع'], ['Riesenwelle stößt zurück','موجة عملاقة تدفع']),
  sanne:   H('Schwester Sanne', 3900, 3.7, 8.0, 1.4, 360, '#ec4899', 'sprint', 'salvo', 'healnova', ['#f3c29a','helmet','#ffffff','gun'], ['4er-Salve','رشقة من 4 طلقات'], ['Heilt das ganze Team in der Nähe','تعالج الفريق القريب']),
  toni:    H('Turbo Toni', 4100, 4.3, 3.5, 1.0, 400, '#f97316', 'sprint', 'daggers', 'leap', ['#e8b48c','spikes','#22d3ee','fists'], ['Schnelle Doppelschläge','ضربات مزدوجة سريعة'], ['Sprungangriff','هجوم بالقفز']),
  droehn:  H('DJ Dröhn', 4300, 3.5, 6.0, 1.7, 600, '#7c3aed', 'heal', 'wave', 'stunnova', ['#b9855c','goggles','#f472b6','barrel'], ['Schallwelle','موجة صوتية'], ['Bass betäubt alle ringsum','صوت يشل من حوله']),
  dana:    H('Drachen-Dana', 5200, 3.6, 4.5, 1.5, 200, '#15803d', 'heal', 'flame', 'dash', ['#f3c29a','ears','#166534','barrel'], ['Drachenfeuer','نار التنين'], ['Sturzflug durch Gegner','انقضاض عبر الأعداء']),
  kraken:  H('Käptn Krake', 4900, 3.4, 6.0, 1.7, 370, '#1e40af', 'shield', 'spread', 'hook', ['#99f6e4','puff','#0f766e','barrel'], ['Breite Breitseide','طلقة واسعة'], ['Tentakel zieht heran','مجس يسحب العدو']),
  glut:    H('Glut', 4400, 3.6, 4.8, 1.4, 190, '#ef4423', 'sprint', 'flame', 'inferno', ['#ffb38a','spikes','#ff7a00','barrel'], ['Flammenwerfer, Brandschaden','قاذف لهب يحرق'], ['Feuerteppich','بساط من النار']),
};
// Preise in Muenzen (nele ist von Anfang an frei)
const PRICES = { nele: 0, brocken: 600, pepper: 900, flitz: 1200, frosti: 1500, moos: 1800, tueftel: 2100, rocco: 2400, sanne: 2700, ulla: 3000, toni: 3300, zisch: 3600,
  bibi: 4000, hanne: 4400, waldo: 4800, karl: 5200, glut: 5600, mimi: 6000, droehn: 6500, mauri: 7000, kraken: 7500, nox: 8500, dana: 10000, vex: 12000 };
for (const k in HEROES) HEROES[k].price = PRICES[k];
// Eigenes Gadget pro Figur: Name und Wirkung
const GADGETS = {
  nele:['Druckluft',{sprint:1,ammo:3}], brocken:['Steinhaut',{shield:2.5}], pepper:['Chili-Suppe',{field:[2.5,4,0,500]}],
  tueftel:['Mini-Geschütz',{turret:1500}], ulla:['Aufwind',{sprint:2,push:[3,12]}], moos:['Kräutertee',{field:[3,4,900,0]}],
  rocco:['Wurfkreis',{ring:[8,350]}], zisch:['Überspannung',{nova:[3,500,.8]}], frosti:['Eiswind',{slow:[4.5,3],shield:1}],
  hanne:['Enterhaken',{push:[5,-10]}], flitz:['Blitzstart',{sprint:2.5,sup:15}], nox:['Schattenmantel',{invis:2.5}],
  karl:['Pulverfass',{nova:[3,900,0]}], bibi:['Honigtopf',{slow:[3.5,3],heal:.25}], mauri:['Bauhelm',{shield:1.2,ammo:3}],
  vex:['Mondschein',{invis:1.5,heal:.3}], mimi:['Minengürtel',{mines:4}], waldo:['Brandung',{push:[3.5,14],nova:[3.5,300,0]}],
  sanne:['Pflaster',{heal:.5}], toni:['Turbo',{sprint:3,shield:.5}], droehn:['Zugabe',{sup:40}],
  dana:['Feuerring',{ring:[12,220],shield:.5}], kraken:['Tintenwolke',{invis:1,slow:[4,3]}], glut:['Hitzewelle',{field:[3,5,0,450],sprint:1}],
};
// Eigene Hypercharge pro Figur: Beschreibung, Start (on), bei jeder Ult (su), dauerhaft (leech, regen, reload, aura, fast)
// Nachbrennen: 1 = Feuer, 2 = Gift
const DOT = { nox: 2, bibi: 2, glut: 1, dana: 1, pepper: 1 };
const HYPERS = {
  nele:['Endlosnägel',{reload:3}], brocken:['Bergkoloss: Schockwelle und Heilung',{on:{heal:.5,nova:[3.5,600,1]}}],
  pepper:['Brennender Körper',{aura:400}], tueftel:['Ult stellt ein Geschütz auf',{su:{turret:2500}}],
  ulla:['Sturmflug: schnell, Ult stößt weg',{fast:1,su:{push:[4,14]}}], moos:['Selbstheilung',{regen:600}],
  rocco:['Ult mit Wurfkreis',{su:{ring:[10,450]}}], zisch:['Ult betäubt ringsum',{su:{nova:[4,400,1]}}],
  frosti:['Eiszeit: alle in der Nähe langsam',{on:{slow:[7,8]},su:{slow:[5,4]}}], hanne:['Ult zieht Gegner an',{su:{push:[6,-12]},fast:1}],
  flitz:['Rasend: schnell und nachladen',{fast:1,reload:1.5}], nox:['Geist: unsichtbar und Lebensraub',{on:{invis:6},leech:.3}],
  karl:['Ult mit Kugelhagel',{su:{ring:[14,500]}}], bibi:['Ult hinterlässt Heilfeld',{su:{field:[3,6,700,0]}}],
  mauri:['Dauerschild zu Beginn, mehr Heilung',{on:{shield:4},regen:250}], vex:['Blutdurst',{leech:.6}],
  mimi:['Minenteppich',{on:{mines:6},su:{mines:3}}], waldo:['Flutwelle stößt alle weg',{on:{push:[6,18],nova:[6,400,0]}}],
  sanne:['Notarzt: heilt das Team',{on:{team:3000},regen:300}], toni:['Überholspur',{fast:1,aura:250}],
  droehn:['Bassboost: Ult lädt sofort halb',{su:{sup:50},reload:1}], dana:['Feuerfeld bei jeder Ult',{su:{field:[3.5,6,0,600]}}],
  kraken:['Fangarme ziehen heran',{on:{push:[7,-14],slow:[7,4]},leech:.2}], glut:['Inferno-Aura',{aura:600,on:{nova:[3,600,0]}}],
};
for (const k in HEROES) [HEROES[k].hdesc, HEROES[k].hfx] = HYPERS[k] || ['Mehr Schaden', {}];
for (const k in HEROES) [HEROES[k].gname, HEROES[k].gfx] = GADGETS[k] || ['Energieschub', { ammo: 2 }];
const MODES = {
  kristall:  { size: [27, 33], players: 6, teams: 2, time: 180 },
  ball:      { size: [31, 43], players: 6, teams: 2, time: 180 },
  knockout:  { size: [25, 29], players: 6, teams: 2, time: 120 },
  showdown:  { size: [39, 39], players: 8, teams: 8, time: 240 },
  tresor:    { size: [27, 37], players: 6, teams: 2, time: 150 },
  kopfgeld:  { size: [27, 33], players: 6, teams: 2, time: 120 },
  zone:      { size: [25, 31], players: 6, teams: 2, time: 150 },
  abraeumen: { size: [25, 29], players: 6, teams: 2, time: 120 },
  duo:       { size: [39, 39], players: 8, teams: 4, time: 240 },
  boss:      { size: [27, 31], players: 3, teams: 1, time: 240 },
  training:  { size: [15, 17], players: 1, teams: 8, time: 3600 },
};
const INTRO = 3;
const BOTNAMES = ['Kiwi', 'Rost', 'Mango', 'Pixel', 'Nudel', 'Blitz', 'Keks', 'Olm', 'Zack', 'Frieda'];

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const num = v => (Number.isFinite(+v) ? +v : 0);

// ---------- Karten ----------  0 Boden, 1 Wand, 2 Busch, 3 Wasser, 4 Metall (unzerstoerbar)
function spawnPoints(mode, W, H) {
  if (mode === 'training') return [{ x: W / 2, y: H - 3 }];
  if (mode === 'showdown' || mode === 'duo') {
    const m = 3.5, c = (W / 2), f = W - 3.5;
    return [[m, m], [c, m], [f, m], [f, c], [f, f], [c, f], [m, f], [m, c]].map(([x, y]) => ({ x, y }));
  }
  const p = [];
  for (let i = 0; i < 3; i++) p.push({ x: W / 2 + (i - 1) * 3, y: H - 2.5 });  // Team 0 unten
  for (let i = 0; i < 3; i++) p.push({ x: W / 2 + (i - 1) * 3, y: 2.5 });      // Team 1 oben
  return p;
}
function reachable(map, W, H, from) {
  const seen = new Uint8Array(W * H), q = [Math.floor(from.y) * W + Math.floor(from.x)];
  seen[q[0]] = 1;
  for (let i = 0; i < q.length; i++) {
    const c = q[i], x = c % W, y = (c / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, n = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen[n] || (map[n] && map[n] !== 2)) continue;
      seen[n] = 1; q.push(n);
    }
  }
  return seen;
}
function makeMap(mode) {
  const [W, H] = MODES[mode].size, spawns = spawnPoints(mode, W, H);
  if (mode === 'training') return { W, H, map: new Array(W * H).fill(0), spawns };
  for (let attempt = 0; attempt < 60; attempt++) {
    const map = new Array(W * H).fill(0);
    const set = (x, y, v) => {
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      map[y * W + x] = v; map[(H - 1 - y) * W + (W - 1 - x)] = v; // punktsymmetrisch = fair
    };
    const shapes = Math.floor(W * H / 38);
    for (let s = 0; s < shapes; s++) {
      const x = Math.floor(rnd(0, W)), y = Math.floor(rnd(0, H / 2 + 1)), k = Math.random();
      const v = k < 0.45 ? 1 : k < 0.85 ? 2 : k < 0.94 ? 3 : 4;
      const w = v === 2 || v === 3 ? 2 + Math.floor(rnd(0, 3)) : 1 + Math.floor(rnd(0, 4));
      const h = v === 2 || v === 3 ? 1 + Math.floor(rnd(0, 3)) : (w > 2 ? 1 : 1 + Math.floor(rnd(0, 3)));
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) set(x + i, y + j, v);
    }
    const clear = (cx, cy, r) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) set(x, y, 0); };
    spawns.forEach(p => clear(p.x, p.y, 1.6));
    clear(W / 2, H / 2, mode === 'zone' || mode === 'boss' ? 4 : 2);
    if (mode === 'tresor') clear(W / 2, H - 7, 2);
    if (mode === 'ball') for (let x = Math.floor(W / 2) - 2; x <= Math.floor(W / 2) + 2; x++) for (let y = 0; y < 4; y++) set(x, y, 0);
    if (mode === 'ball') for (const x of [Math.floor(W / 2) - 3, Math.floor(W / 2) + 3]) for (const y of [0, 1, H - 2, H - 1]) set(x, y, 4);
    const seen = reachable(map, W, H, spawns[0]);
    if (spawns.every(p => seen[Math.floor(p.y) * W + Math.floor(p.x)]) && seen[Math.floor(H / 2) * W + Math.floor(W / 2)]) return { W, H, map, spawns };
  }
  return { W, H, map: new Array(W * H).fill(0), spawns };
}

// ---------- Raum / Spiel ----------
const rooms = new Map();
let nextId = 1;

class Room {
  constructor(key, mode, code, max = MODES[mode].players, theme = -1) {
    Object.assign(this, { key, mode, code, state: 'lobby', max, theme, players: [], countdown: 1, lastLobby: 0 });
  }
  humans() { return this.players.filter(p => p.conn); }
  send(o) { for (const p of this.humans()) p.conn.send(o); }
  lobbyInfo() {
    for (const h of this.humans()) h.conn.send({ t: 'lobby', code: this.code, mode: this.mode, max: this.max, theme: this.theme, host: this.players[0] === h,
      players: this.players.map(p => ({ name: p.name, hero: p.hero })) });
  }
  start() {
    const M = MODES[this.mode];
    Object.assign(this, makeMap(this.mode));
    while (this.players.length < this.max) this.players.push(newPlayer(pick(BOTNAMES), pick(Object.keys(HEROES)), null));
    Object.assign(this, { state: 'play', time: 0, shots: [], bombs: [], mines: [], zones: [], turrets: [], items: [], boxes: [], events: [],
      score: [0, 0], safes: [], hot: null, bossUnit: null, hold: null, spawnTimer: 3, gas: 0, ball: null, kickoff: 0, round: 1, roundPause: 0, snap: 0, intro: this.mode === 'training' ? 0 : INTRO });
    // Schwierigkeit nach den Pokalen der gewaehlten Figur
    this.level = Math.max(0, ...this.humans().map(p => [50, 100, 200, 300, 450, 600, 1000].filter(s => p.tr > s).length));
    this.tier = Math.max(0, ...this.humans().map(p => p.wins || 0));
    this.level = Math.min(7, this.level + Math.floor(this.tier / 3));
    // Gruppe "zusammen": Freunde auf die Plaetze von Team 0 verteilen
    if (this.together && M.teams === 2) {
      const order = [...this.players.filter(p => p.conn), ...this.players.filter(p => !p.conn)], half = Math.ceil(order.length / 2);
      this.players = [];
      for (let i = 0; i < half; i++) { this.players.push(order[i]); if (order[half + i]) this.players.push(order[half + i]); }
    }
    let n0 = 0, n1 = 0;
    this.players.forEach((p, i) => {
      p.team = M.teams === 1 ? 0 : M.teams === 2 ? i % 2 : this.mode === 'duo' ? Math.floor(i / 2) : i;
      if (M.teams <= 2) p.spawn = this.spawns[p.team === 0 ? n0++ : 3 + n1++];
      else if (this.mode === 'duo') { const s = this.spawns[p.team * 2]; p.spawn = { x: s.x + (i % 2) * 1.2, y: s.y }; }
      else p.spawn = this.spawns[Math.floor(i * 8 / this.players.length)];
      Object.assign(p, { kills: 0, deaths: 0, cubes: 0, gems: 0, stars: 2, sup: 0, gadgets: 3, rank: 0, hc: 0, hyper: 0, gfx: 0, lastGadget: -99 });
      this.respawn(p);
    });
    if (this.mode === 'ball') this.resetBall();
    if (this.mode === 'tresor') {
      this.safes = [0, 1].map(team => ({ id: nextId++, team, x: this.W / 2, y: team === 0 ? this.H - 6.5 : 6.5, hp: 45000 + 5000 * this.tier, max: 45000 + 5000 * this.tier, cd: 1,
        gun: { team, name: 'Tresor', cubes: 0, boost: 1 + 0.08 * this.tier, sup: 0, kills: 0, hero: 'nele' } }));
      this.score = [100, 100];
    }
    if (this.mode === 'zone') this.hot = { x: this.W / 2, y: this.H / 2, r: 1.7, p: [0, 0] };
    if (this.mode === 'boss') {
      const b = Object.assign(newPlayer('Mega-Bot', 'brocken', null), { team: 1, spawn: { x: this.W / 2, y: 4 }, big: { hp: Math.round((45000 + 28000 * this.players.length) * (1 + 0.1 * this.tier)), size: 2.2 }, kills: 0, deaths: 0, cubes: 0, gems: 0, stars: 0, sup: 0, gadgets: 0 });
      this.respawn(b); b.shield = 0; this.players.push(b); this.bossUnit = b; this.score = [100, 0];
      b.boost = 0.8 + 0.06 * this.tier; this.wave = 12;
      // Helfer des Bosses: liegen bereit und kommen in Wellen
      for (let n = 0; n < Math.min(8, 4 + Math.floor(this.tier / 2)); n++) {
        const ranged = n % 2 === 1;
        this.players.push(Object.assign(newPlayer(ranged ? 'Schütze' : 'Schläger', ranged ? 'nele' : 'flitz', null), { team: 1, spawn: { x: this.W / 2, y: 4 },
          mini: { hp: 1200 + 200 * this.tier, size: 0.75, ranged }, boost: 0.7 + 0.07 * this.tier, dead: 1e9, kills: 0, deaths: 0, cubes: 0, gems: 0, stars: 0, sup: 0, gadgets: 0, x: 0, y: 0, queue: [] }));
      }
    }
    if (this.mode === 'showdown' || this.mode === 'duo') {
      for (let n = 0; n < 16; n++) {
        for (let t = 0; t < 50; t++) {
          const x = Math.floor(rnd(2, this.W - 2)) + 0.5, y = Math.floor(rnd(2, this.H - 2)) + 0.5;
          if (this.tile(x, y) === 0 && this.spawns.every(s => Math.hypot(s.x - x, s.y - y) > 4)) { this.boxes.push({ id: nextId++, x, y, hp: 3000 }); break; }
        }
      }
    }
    if (this.mode === 'training') for (const [x, y, hp, big] of [[7.5, 5, 40000, 1], [3, 8, 900], [12, 8, 900], [4, 4, 900], [11, 4, 900]]) {
      const d = Object.assign(newPlayer(big ? 'Roboter' : 'Mini-Bot', 'brocken', null), { team: 9, spawn: { x, y }, dummy: { hp, size: big ? 2 : 0.6 }, kills: 0, deaths: 0, cubes: 0, gems: 0, sup: 0, gadgets: 0 });
      this.respawn(d); this.players.push(d);
    }
    const theme = this.theme >= 0 ? this.theme : Math.floor(rnd(0, 4)); // fuer alle gleich
    for (const p of this.humans()) p.conn.send({ t: 'start', you: p.id, team: p.team, mode: this.mode, W: this.W, H: this.H, map: this.map,
      theme, intro: this.intro, players: this.players.map(q => ({ id: q.id, name: q.name, hero: q.hero, team: q.team, size: (q.dummy || q.big || q.mini || {}).size, mini: !!q.mini })) });
  }
  respawn(p) {
    const H = HEROES[p.hero], hp = p.dummy ? p.dummy.hp : p.big ? p.big.hp : p.mini ? p.mini.hp : Math.round(H.hp * (p.boost || 1));
    Object.assign(p, { x: p.spawn.x, y: p.spawn.y, maxhp: hp, hp, ammo: 3, dead: 0, shield: 2, slow: 0, sprint: 0,
      lastHit: -9, lastShot: -9, stun: 0, invis: 0, dot: null, dash: null, mx: 0, my: 0, dir: p.team === 1 ? Math.PI / 2 : -Math.PI / 2, queue: [], cd: 0, leap: null, kx: 0, ky: 0, think: 0, gfx: 0, burn: null });
  }
  resetBall() { this.ball = { x: this.W / 2, y: this.H / 2, vx: 0, vy: 0, owner: 0, lock: 0 }; }
  tile(x, y) {
    const tx = Math.floor(x), ty = Math.floor(y);
    return tx < 0 || ty < 0 || tx >= this.W || ty >= this.H ? 4 : this.map[ty * this.W + tx];
  }
  blocked(x, y, r) {
    for (const [ox, oy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) { const t = this.tile(x + ox, y + oy); if (t === 1 || t === 3 || t === 4) return true; }
    return this.boxes.some(b => Math.abs(b.x - x) < 0.5 + r && Math.abs(b.y - y) < 0.5 + r) || this.safes.some(b => Math.abs(b.x - x) < 0.8 + r && Math.abs(b.y - y) < 0.8 + r);
  }
  move(o, dx, dy, r = R) {
    if (!this.blocked(o.x + dx, o.y, r)) o.x += dx;
    if (!this.blocked(o.x, o.y + dy, r)) o.y += dy;
  }
  breakWall(x, y, rad) {
    for (let ty = Math.floor(y - rad); ty <= y + rad; ty++) for (let tx = Math.floor(x - rad); tx <= x + rad; tx++) {
      if (tx < 0 || ty < 0 || tx >= this.W || ty >= this.H || Math.hypot(tx + 0.5 - x, ty + 0.5 - y) > rad + 0.3) continue;
      const i = ty * this.W + tx;
      if (this.map[i] === 1 || this.map[i] === 2) { this.map[i] = 0; this.events.push({ e: 'break', x: tx, y: ty }); }
    }
  }
  enemies(team) { return this.players.filter(p => !p.dead && p.team !== team); }
  sees(team, q) { // Busch-Tarnung und Unsichtbarkeit
    if (q.team === team) return true;
    if (q.invis > 0) return false;
    if (this.tile(q.x, q.y) !== 2 || this.time - q.lastShot < 1 || this.time - q.lastHit < 0.6 || q.gems > 0 && this.mode === 'ball') return true;
    return this.players.some(p => p.team === team && !p.dead && dist(p, q) < 2.3);
  }

  damage(q, amount, by) {
    if (q.dead || q.leap) return;
    if (q.shield > 0) { this.events.push({ e: 'block', x: q.x, y: q.y }); return; }
    if (q.hyper > 0) amount *= 0.8;
    q.hp -= amount; q.lastHit = this.time;
    if (by && by !== q && DOT[by.hero]) q.burn = this.burnOf(by);
    if (by && by !== q && by.hyper > 0 && !by.dead) { const l = HEROES[by.hero]?.hfx.leech; if (l) by.hp = Math.min(by.maxhp, by.hp + amount * l); }
    this.events.push({ e: 'hit', x: q.x, y: q.y, v: Math.round(amount) });
    if (by && by !== q) by.sup = Math.min(100, by.sup + amount / 45);
    if (by && by !== q && by.hasHyp && !(by.hyper > 0)) by.hc = Math.min(100, (by.hc || 0) + amount / 200);
    if (q.hp <= 0) this.kill(q, by);
  }
  kill(q, by) {
    q.hp = 0; q.dot = null; q.dash = null; q.dead = 3.5; q.deaths++; q.queue = []; q.leap = null;
    this.events.push({ e: 'die', x: q.x, y: q.y, by: by ? by.name : 'Nebel', who: q.name });
    if (by) by.kills++;
    if (this.mode === 'kopfgeld') {
      const team = by ? by.team : 1 - q.team;
      this.score[team] += q.stars; if (by) by.stars = Math.min(7, by.stars + 1); q.stars = 2;
    }
    if (this.mode === 'abraeumen') this.score[by ? by.team : 1 - q.team]++;
    if (this.mode === 'boss') q.dead = q.big || q.mini ? 1e9 : 4;
    if (this.mode === 'duo') {
      const mate = this.players.find(o => o !== q && o.team === q.team);
      q.dead = mate && !mate.dead ? 10 : 1e9;
      for (let i = 0; i <= q.cubes; i++) this.items.push({ id: nextId++, k: 'cube', x: q.x + rnd(-0.6, 0.6), y: q.y + rnd(-0.6, 0.6) });
      q.cubes = 0;
      if (mate && mate.dead) mate.dead = 1e9;
      if (this.players.every(o => o.team !== q.team || o.dead)) {
        const rank = new Set(this.players.filter(o => !o.dead).map(o => o.team)).size + 1;
        for (const o of this.players) if (o.team === q.team) o.rank = rank;
      }
    }
    if (this.ball && this.ball.owner === q.id) this.ball.owner = 0;
    for (let i = 0; i < q.gems; i++) this.items.push({ id: nextId++, k: 'gem', x: q.x + rnd(-1, 1), y: q.y + rnd(-1, 1) });
    q.gems = 0;
    if (this.mode === 'showdown') {
      q.dead = 1e9;
      q.rank = this.players.filter(p => !p.dead).length + 1;
      for (let i = 0; i <= q.cubes; i++) this.items.push({ id: nextId++, k: 'cube', x: q.x + rnd(-0.6, 0.6), y: q.y + rnd(-0.6, 0.6) });
    }
    if (this.mode === 'knockout') q.dead = 1e9;
  }
  power(p) { return (1 + p.cubes * 0.1) * (p.boost || (p.conn ? 1 : 0.6 + 0.1 * this.level)) * (p.hyper > 0 ? 1.25 : 1); }
  bullet(p, a, o) {
    this.shots.push(Object.assign({ id: nextId++, owner: p, team: p.team, x: p.x, y: p.y, vx: Math.cos(a) * (o.speed || 12), vy: Math.sin(a) * (o.speed || 12),
      left: o.range, range: o.range, size: 0.18, dmg: 100, hits: new Set(), k: p.hero }, o, { dmg: o.dmg * this.power(p) }));
  }

  burnOf(by) { return { t: 3, by, k: DOT[by.hero], dps: (by.hyper > 0 ? 600 : 100 + clamp(((by.boost || 1) - 1) / 0.72, 0, 1) * 300) / 3 }; }
  // Schaden an Boxen, Tresoren und Geschützen, mit Nachbrennen
  hitObj(o, dmg, by) { o.hp -= dmg; if (by && DOT[by.hero]) o.burn = this.burnOf(by); }
  nova(p, rad, dmg, stun) {
    this.events.push({ e: 'boom', x: p.x, y: p.y, r: rad });
    for (const q of this.enemies(p.team)) if (dist(p, q) < rad && !q.leap) { if (q.shield <= 0) q.stun = stun; this.damage(q, dmg, p); }
    for (const b of [...this.boxes, ...this.safes]) if (b.team !== p.team && dist(p, b) < rad) this.hitObj(b, dmg, p);
  }
  attack(p, a, frac, isSuper) {
    if (p.dead || p.leap || p.dash || p.stun > 0 || this.intro > 0) return;
    const h = HEROES[p.hero], range = h.range, d = h.dmg;
    if (this.ball && this.ball.owner === p.id) { // Schuss mit Ball
      const sp = isSuper && p.sup >= 100 ? 22 : 13;
      if (sp === 22) p.sup = 0;
      Object.assign(this.ball, { owner: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, lock: 0.3 });
      p.lastShot = this.time; return;
    }
    if (isSuper) { if (p.sup < 100) return; p.sup = 0; }
    else { if (p.ammo < 1 || p.cd > 0) return; p.ammo -= 1; }
    p.cd = 0.3; p.dir = a; p.lastShot = this.time; p.shield = 0; p.invis = 0;
    this.events.push({ e: isSuper ? 'super' : 'shoot', x: p.x, y: p.y, k: p.hero });
    const salvo = (n, gap, fn) => { for (let i = 0; i < n; i++) p.queue.push({ at: this.time + i * gap, fn: () => fn(i) }); };
    const fan = (n, step, o) => { for (let i = 0; i < n; i++) this.bullet(p, a + (i - (n - 1) / 2) * step, o); };
    if (isSuper && p.hyper > 0 && HEROES[p.hero].hfx.su) this.effect(p, HEROES[p.hero].hfx.su);
    const dd = clamp(frac, 0.15, 1) * range, tx = p.x + Math.cos(a) * dd, ty = p.y + Math.sin(a) * dd;
    const lob = (x, y, dmg, rad, extra) => this.bombs.push(Object.assign({ owner: p, team: p.team, sx: p.x, sy: p.y, tx: x, ty: y, t: 0, dur: 0.8, dmg: dmg * this.power(p), rad }, extra));
    const zone = (r, t, heal, dps) => this.zones.push({ owner: p, team: p.team, x: tx, y: ty, r, t, heal, dps: dps * this.power(p) });
    switch (isSuper ? h.super : h.atk) {
      case 'salvo': salvo(4, 0.09, i => this.bullet(p, a + (i % 2 ? 0.03 : -0.03), { dmg: d, range })); break;
      case 'storm': salvo(12, 0.06, i => this.bullet(p, a + (i % 3 - 1) * 0.07, { dmg: d, range: range + 1.5, speed: 15, breaks: true, pierce: true })); break;
      case 'punch': salvo(4, 0.11, i => this.bullet(p, a + (i % 2 ? 0.25 : -0.25), { dmg: d, range, speed: 13, size: 0.45, pierce: true })); break;
      case 'leap': {
        let j = clamp(frac, 0.2, 1) * 7;
        while (j > 0.2 && this.blocked(p.x + Math.cos(a) * j, p.y + Math.sin(a) * j, R)) j -= 0.25;
        p.leap = { sx: p.x, sy: p.y, tx: p.x + Math.cos(a) * j, ty: p.y + Math.sin(a) * j, t: 0 };
        break; }
      case 'spread': fan(5, 0.14, { dmg: d, range }); break;
      case 'blast': fan(9, 0.13, { dmg: d * 1.1, range: range + 1, breaks: true, knock: 9 }); break;
      case 'bomb': lob(tx, ty, d, 1.3); break;
      case 'turret': case 'drone':
        this.turrets = this.turrets.filter(t => t.owner !== p);
        this.turrets.push({ id: nextId++, owner: p, team: p.team, x: p.x + Math.cos(a) * 0.9, y: p.y + Math.sin(a) * 0.9, hp: 3000, cd: 0.5, fly: h.super === 'drone' });
        break;
      case 'arrow': this.bullet(p, a, { dmg: d, range, speed: 17, grow: true }); break;
      case 'feather': this.bullet(p, a, { dmg: 1600, range: 16, speed: 20, pierce: true, slow: 2.5, size: 0.4, breaks: true }); break;
      case 'medic': this.bullet(p, a, { dmg: d, range, speed: 11, size: 0.3, heal: 700, bounce: 2 }); break;
      case 'garden': zone(2.6, 8, 800, 180); break;
      case 'boomerang': this.bullet(p, a, { dmg: d, range, speed: 13, size: 0.3, pierce: true, back: true }); break;
      case 'ringthrow': for (let i = 0; i < 8; i++) this.bullet(p, a + i * Math.PI / 4, { dmg: d * 1.2, range, speed: 13, size: 0.3, pierce: true, back: true }); break;
      case 'chain': this.bullet(p, a, { dmg: d, range, speed: 15, size: 0.22, chain: 2 }); break;
      case 'stunnova': this.nova(p, 3.8, 900 * this.power(p), 1.4); break;
      case 'snow': fan(3, 0.17, { dmg: d, range, speed: 11, size: 0.25, slow: 1.2 }); break;
      case 'freeze': this.nova(p, 4.5, 500 * this.power(p), 2.2); break;
      case 'sweep': fan(5, 0.3, { dmg: d, range, speed: 14, size: 0.35, pierce: true }); break;
      case 'hook': this.bullet(p, a, { dmg: 700, range: 9, speed: 18, size: 0.45, pull: true }); break;
      case 'daggers': salvo(2, 0.08, i => this.bullet(p, a + (i ? 0.08 : -0.08), { dmg: d, range, speed: 16 })); break;
      case 'dash': p.dash = { vx: Math.cos(a) * 16, vy: Math.sin(a) * 16, t: 0.35, hits: new Set(), dmg: 900 * this.power(p) }; break;
      case 'stars': fan(3, 0.2, { dmg: d, range, speed: 15, size: 0.2 }); break;
      case 'vanish': p.invis = 8; p.sprint = 8; break;
      case 'cluster': lob(tx, ty, d, 1.1, { split: true }); break;
      case 'meteor': salvo(6, 0.18, () => lob(tx + rnd(-2, 2), ty + rnd(-2, 2), 900, 1.4)); break;
      case 'sting': salvo(5, 0.07, i => this.bullet(p, a + (i - 2) * 0.04, { dmg: d, range, speed: 14, size: 0.14 })); break;
      case 'brick': this.bullet(p, a, { dmg: d, range, speed: 11, size: 0.45, knock: 4 }); break;
      case 'fortress': {
        const cx = p.x + Math.cos(a) * 2, cy = p.y + Math.sin(a) * 2;
        for (let i = -2; i <= 2; i++) {
          const x = Math.floor(cx - Math.sin(a) * i), y = Math.floor(cy + Math.cos(a) * i), n = y * this.W + x;
          const busy = this.players.some(q => !q.dead && Math.abs(q.x - x - 0.5) < 0.9 && Math.abs(q.y - y - 0.5) < 0.9);
          if (x >= 0 && y >= 0 && x < this.W && y < this.H && this.map[n] === 0 && !busy) { this.map[n] = 1; this.events.push({ e: 'build', x, y }); }
        }
        break; }
      case 'flame': salvo(6, 0.05, i => this.bullet(p, a + (i % 3 - 1) * 0.14, { dmg: d, range, speed: 11, size: 0.3, pierce: true })); break;
      case 'inferno': zone(2.8, 7, 0, 650); break;
      case 'bats': this.bullet(p, a, { dmg: d, range, speed: 12, size: 0.3, steal: 0.5 }); break;
      case 'swarm': fan(7, 0.16, { dmg: d, range: range + 1, speed: 12, size: 0.3, steal: 0.6, pierce: true }); break;
      case 'mines': for (let i = -1; i <= 1; i++) this.mines.push({ owner: p, team: p.team, x: p.x + Math.cos(a + i * 0.8) * 1.5, y: p.y + Math.sin(a + i * 0.8) * 1.5, arm: 0.8, t: 35, dmg: 1200 * this.power(p) }); break;
      case 'wave': this.bullet(p, a, { dmg: d, range, speed: 10, size: 0.25, spread: 1.2, pierce: true }); break;
      case 'tsunami': this.bullet(p, a, { dmg: 1400, range: 10, speed: 10, size: 0.9, spread: 2, pierce: true, knock: 12, breaks: true }); break;
      case 'healnova':
        this.events.push({ e: 'gadget', x: p.x, y: p.y });
        for (const q of this.players) if (!q.dead && q.team === p.team && dist(p, q) < 5) { q.hp = Math.min(q.maxhp, q.hp + 2200); this.events.push({ e: 'heal', x: q.x, y: q.y, v: 2200 }); }
        break;
    }
  }
  hyper(p) {
    if (p.dead || this.intro > 0 || !p.hasHyp || p.hc < 100) return;
    p.hc = 0; p.hyper = 12;
    this.events.push({ e: 'super', x: p.x, y: p.y, k: p.hero });
    const on = HEROES[p.hero].hfx.on; if (on) this.effect(p, on);
  }
  gadget(p) {
    if (p.dead || this.intro > 0 || (p.conn && !p.hasGad) || this.time - (p.lastGadget ?? -99) < 20) return;
    p.lastGadget = this.time; p.gfx = 3;
    this.effect(p, HEROES[p.hero].gfx);
    this.events.push({ e: 'gadget', x: p.x, y: p.y });
  }
  effect(p, g) {
    const near = r => this.enemies(p.team).filter(q => dist(p, q) < r && !q.leap);
    if (g.sprint) p.sprint = g.sprint * 2;
    if (g.invis) p.invis = g.invis * 2;
    if (g.heal) p.hp = Math.min(p.maxhp, p.hp + p.maxhp * g.heal);
    if (g.ammo) p.ammo = Math.min(3, p.ammo + g.ammo);
    if (g.sup) p.sup = Math.min(100, p.sup + g.sup);
    if (g.nova) this.nova(p, g.nova[0], g.nova[1] * this.power(p), g.nova[2]);
    if (g.shield) p.shield = g.shield * 2;
    if (g.ring) for (let i = 0; i < g.ring[0]; i++) this.bullet(p, i * Math.PI * 2 / g.ring[0], { dmg: g.ring[1], range: 5, speed: 11, size: 0.25 });
    if (g.field) this.zones.push({ owner: p, team: p.team, x: p.x, y: p.y, r: g.field[0], t: g.field[1], heal: g.field[2], dps: g.field[3] * this.power(p) });
    if (g.mines) for (let i = 0; i < g.mines; i++) this.mines.push({ owner: p, team: p.team, x: p.x + Math.cos(i * Math.PI * 2 / g.mines) * 1.5, y: p.y + Math.sin(i * Math.PI * 2 / g.mines) * 1.5, arm: 0.8, t: 25, dmg: 900 * this.power(p) });
    if (g.turret) { this.turrets = this.turrets.filter(t => t.owner !== p); this.turrets.push({ id: nextId++, owner: p, team: p.team, x: p.x, y: p.y, hp: g.turret, cd: 0.5, fly: false }); }
    if (g.slow) for (const q of near(g.slow[0])) q.slow = g.slow[1];
    if (g.push) for (const q of near(g.push[0])) { const d = dist(p, q) || 1; q.kx = (q.x - p.x) / d * g.push[1]; q.ky = (q.y - p.y) / d * g.push[1]; }
    if (g.team) for (const q of this.players) if (!q.dead && q.team === p.team) { q.hp = Math.min(q.maxhp, q.hp + g.team); this.events.push({ e: 'heal', x: q.x, y: q.y, v: g.team }); }
  }
  autoAim(p) {
    let best = null, bd = 1e9;
    for (const q of [...this.enemies(p.team).filter(q => this.sees(p.team, q)), ...this.turrets.filter(t => t.team !== p.team), ...this.safes.filter(t => t.team !== p.team), ...this.boxes]) {
      const d = dist(p, q); if (d < bd) { bd = d; best = q; }
    }
    if (this.ball && this.ball.owner === p.id) return { a: p.team === 0 ? Math.atan2(-p.y, this.W / 2 - p.x) : Math.atan2(this.H - p.y, this.W / 2 - p.x), f: 1 };
    return best ? { a: Math.atan2(best.y - p.y, best.x - p.x), f: bd / HEROES[p.hero].range } : { a: p.dir, f: 0.7 };
  }

  // Wegsuche fuer Bots
  nextStep(p, goal) {
    const W = this.W, s = Math.floor(p.y) * W + Math.floor(p.x), g = Math.floor(clamp(goal.y, 0, this.H - 1)) * W + Math.floor(clamp(goal.x, 0, W - 1));
    if (s === g) return goal;
    const prev = new Int32Array(W * this.H).fill(-1), q = [g]; prev[g] = g;
    for (let i = 0; i < q.length; i++) {
      const c = q[i], x = c % W, y = (c / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, n = ny * W + nx;
        if (nx < 0 || ny < 0 || nx >= W || ny >= this.H || prev[n] >= 0 || (this.map[n] && this.map[n] !== 2)) continue;
        prev[n] = c; q.push(n);
        if (n === s) return { x: c % W + 0.5, y: ((c / W) | 0) + 0.5 };
      }
    }
    return goal;
  }
  // Der grosse Roboter im Bosskampf: laeuft zum naechsten Gegner, Stampfer und Kugelring
  bossBot(p) {
    const foe = this.enemies(p.team).sort((a, b) => dist(p, a) - dist(p, b))[0];
    p.stun = 0; p.mx = p.my = 0;
    if (!foe) return;
    const d = dist(p, foe), step = this.nextStep(p, foe), l = Math.hypot(step.x - p.x, step.y - p.y) || 1;
    if (d > 2) { p.mx = (step.x - p.x) / l * 0.55; p.my = (step.y - p.y) / l * 0.55; }
    if (this.time > (p.stomp || 3) && d < 3.5) { p.stomp = this.time + 3; this.nova(p, 3.5, 900 + 120 * this.level, 0.3); }
    if (this.time > (p.ring || 4)) {
      p.ring = this.time + 3.5 - this.level * 0.2; p.lastShot = this.time;
      for (let i = 0; i < 12; i++) this.bullet(p, i * Math.PI / 6 + this.time, { dmg: 550, range: 10, speed: 7, size: 0.35 });
    }
    // Unter halbem Leben wird er wuetend: Meteore auf die Spieler
    if (p.hp < p.maxhp / 2 && this.time > (p.meteor || 0)) {
      p.meteor = this.time + 4;
      for (const q of this.enemies(p.team)) this.bombs.push({ owner: p, team: p.team, sx: p.x, sy: p.y, tx: q.x, ty: q.y, t: 0, dur: 1.2, dmg: 900 * this.power(p), rad: 1.5 });
    }
  }
  // Kleine Roboter: Schlaeger hauen aus der Naehe, Schuetzen schiessen
  miniBot(p) {
    const foe = this.enemies(p.team).filter(q => this.sees(p.team, q)).sort((a, b) => dist(p, a) - dist(p, b))[0];
    p.mx = p.my = 0;
    if (!foe) return;
    const d = dist(p, foe), step = this.nextStep(p, foe), l = Math.hypot(step.x - p.x, step.y - p.y) || 1;
    if (d > (p.mini.ranged ? 5 : 0.9)) { p.mx = (step.x - p.x) / l; p.my = (step.y - p.y) / l; }
    if (this.time < (p.hit || 0) || p.stun > 0) return;
    if (p.mini.ranged && d < 6.5) { p.hit = this.time + 1.5; p.lastShot = this.time; this.bullet(p, Math.atan2(foe.y - p.y, foe.x - p.x), { dmg: 320, range: 7, speed: 9, k: 'turret' }); }
    else if (!p.mini.ranged && d < 1.3) { p.hit = this.time + 0.9; this.damage(foe, 420 * this.power(p), p); }
  }
  spawnWave(dt) {
    if ((this.wave -= dt) > 0) return;
    this.wave = Math.max(8, 18 - this.tier * 0.8);
    const b = this.bossUnit;
    this.players.filter(p => p.mini && p.dead).slice(0, 2 + Math.floor(this.tier / 4)).forEach((p, i) => {
      p.spawn = { x: b.x, y: b.y };
      for (let n = 0; n < 8; n++) { const x = b.x + Math.cos(n + i * 3) * 2.5, y = b.y + Math.sin(n + i * 3) * 2.5; if (!this.blocked(x, y, R)) { p.spawn = { x, y }; break; } }
      this.respawn(p); p.shield = 0.5;
      this.events.push({ e: 'gadget', x: p.x, y: p.y });
    });
  }
  bot(p) {
    const H = HEROES[p.hero], superRange = H.super === 'leap' ? 7 : H.range;
    if (this.time < (p.think || 0)) return;
    p.think = this.time + rnd(0.15, 0.3) + (7 - this.level) * 0.05;
    const foes = this.enemies(p.team).filter(q => this.sees(p.team, q)).sort((a, b) => dist(p, a) - dist(p, b));
    const foe = foes[0], fd = foe ? dist(p, foe) : 1e9, low = p.hp < p.maxhp * 0.35;
    let goal = null;
    const near = arr => arr.slice().sort((a, b) => dist(p, a) - dist(p, b))[0];
    if (this.mode === 'kristall') goal = p.gems >= 6 ? p.spawn : near(this.items) || { x: this.W / 2, y: this.H / 2 };
    else if (this.mode === 'ball') goal = this.ball.owner === p.id ? { x: this.W / 2, y: p.team === 0 ? 1 : this.H - 1 } : this.ball;
    else if (this.mode === 'tresor') goal = foe && fd < 5 ? foe : this.safes[1 - p.team];
    else if (this.mode === 'zone') goal = foe && fd < 4 ? foe : { x: this.hot.x + (p.id % 3 - 1) * 0.8, y: this.hot.y };
    else if (this.mode === 'boss') goal = this.bossUnit;
    else if (this.mode === 'showdown' || this.mode === 'duo') {
      const limit = this.gas + 2, inGas = p.x < limit || p.y < limit || p.x > this.W - limit || p.y > this.H - limit;
      goal = inGas ? { x: this.W / 2, y: this.H / 2 } : near(this.items) || near(this.boxes) || foe || { x: this.W / 2, y: this.H / 2 };
    } else goal = foe || { x: this.W / 2, y: this.H / 2 };
    if (low && foe && fd < 6) goal = p.spawn;
    else if (foe && fd < H.range * 0.8 && this.mode !== 'ball') goal = { x: p.x + (p.y - foe.y) * rnd(-1, 1), y: p.y - (p.x - foe.x) * rnd(-1, 1) };
    const step = this.nextStep(p, goal), dx = step.x - p.x, dy = step.y - p.y, l = Math.hypot(dx, dy);
    p.mx = l > 0.15 ? dx / l : 0; p.my = l > 0.15 ? dy / l : 0;
    if (this.ball && this.ball.owner === p.id) {
      if (p.team === 0 ? p.y < 11 : p.y > this.H - 11) { const a = this.autoAim(p); this.attack(p, a.a + rnd(-0.15, 0.15), 1, p.sup >= 100); }
      return;
    }
    const target = foe && fd < H.range ? foe : near([...this.boxes, ...this.safes.filter(o => o.team !== p.team)].filter(b => dist(p, b) < H.range * 0.9));
    if (target && Math.random() < 0.25 + 0.1 * this.level) {
      const d = dist(p, target), a = Math.atan2(target.y - p.y, target.x - p.x) + rnd(-1, 1) * (0.35 - 0.045 * this.level);
      this.attack(p, a, d / (p.sup >= 100 ? superRange : H.range), p.sup >= 100);
    }
    if (low && Math.random() < 0.1) this.gadget(p);
  }

  update(dt) {
    if (this.intro > 0) { this.intro -= dt; return; }
    this.time += dt;
    for (const p of this.players) {
      if (p.dead) {
        p.dead -= dt;
        if (p.dead <= 0) { this.respawn(p); }
        continue;
      }
      if (p.dummy) { p.mx = p.my = 0; }
      else if (p.big) this.bossBot(p);
      else if (p.mini) this.miniBot(p);
      else if (!p.conn) this.bot(p);
      else if (p.input) { p.mx = p.input.x; p.my = p.input.y; }
      if (this.mode === 'training' && p.conn && !(p.hyper > 0)) p.hc = 100;
      p.hyper = Math.max(0, (p.hyper || 0) - dt); p.cd -= dt; p.shield = Math.max(0, p.shield - dt); p.slow = Math.max(0, p.slow - dt); p.sprint = Math.max(0, p.sprint - dt);
      p.gfx = Math.max(0, (p.gfx || 0) - dt);
      if (p.burn) {
        if (p.dead || (p.burn.t -= dt) <= 0) p.burn = null;
        else if (p.shield <= 0) { p.hp -= p.burn.dps * dt; p.lastHit = this.time; if (p.hp <= 0) { const by = p.burn.by; p.burn = null; this.kill(p, by); } }
      }
      if (p.hyper > 0) {
        const h = HEROES[p.hero].hfx;
        if (h.fast) p.sprint = Math.max(p.sprint, 0.2);
        if (h.regen) p.hp = Math.min(p.maxhp, p.hp + h.regen * dt);
        if (h.reload) p.ammo = Math.min(3, p.ammo + h.reload * dt);
        if (h.aura) for (const o of [...this.boxes, ...this.safes]) if (o.team !== p.team && dist(p, o) < 2.5) this.hitObj(o, h.aura * dt, p);
        if (h.aura) for (const q of this.enemies(p.team)) if (dist(p, q) < 2.5 && !q.leap && q.shield <= 0) { q.hp -= h.aura * dt; q.lastHit = this.time; if (q.hp <= 0) this.kill(q, p); }
      }
      p.stun = Math.max(0, p.stun - dt); p.invis = Math.max(0, p.invis - dt);
      if (p.dot) {
        p.hp -= p.dot.dps * dt; p.dot.t -= dt; p.lastHit = this.time;
        if (p.hp <= 0) { this.kill(p, p.dot.by); continue; }
        if (p.dot.t <= 0) p.dot = null;
      }
      p.ammo = Math.min(3, p.ammo + dt / HEROES[p.hero].reload);
      if (this.time - p.lastHit > 3 && this.time - p.lastShot > 3) p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.13 * dt);
      while (p.queue.length && p.queue[0].at <= this.time) p.queue.shift().fn();
      if (p.leap) {
        const L = p.leap; L.t += dt / 0.7;
        const k = Math.min(1, L.t);
        p.x = L.sx + (L.tx - L.sx) * k; p.y = L.sy + (L.ty - L.sy) * k;
        if (L.t >= 1) {
          p.leap = null; this.breakWall(p.x, p.y, 2);
          this.events.push({ e: 'boom', x: p.x, y: p.y, r: 2.4 });
          for (const q of this.enemies(p.team)) if (dist(p, q) < 2.4) this.damage(q, 1100 * this.power(p), p);
          for (const b of [...this.boxes, ...this.safes]) if (b.team !== p.team && dist(p, b) < 2.4) this.hitObj(b, 1500, p);
        }
        continue;
      }
      if (p.dash) {
        const D = p.dash; D.t -= dt; this.move(p, D.vx * dt, D.vy * dt);
        for (const q of this.enemies(p.team)) if (!D.hits.has(q) && dist(p, q) < 1.1) { D.hits.add(q); this.damage(q, D.dmg, p); }
        for (const o of [...this.turrets, ...this.boxes, ...this.safes]) if (o.team !== p.team && !D.hits.has(o) && dist(p, o) < 1.3) { D.hits.add(o); this.hitObj(o, D.dmg, p); }
        if (D.t <= 0) p.dash = null;
        continue;
      }
      if (p.stun > 0) continue;
      const sp = (p.big ? 3 : p.mini ? (p.mini.ranged ? 2.3 : 3.1) : HEROES[p.hero].speed) * (p.slow ? 0.55 : 1) * (p.sprint ? 1.4 : 1) * (p.hyper > 0 ? 1.2 : 1);
      if (p.mx || p.my) p.dir = Math.atan2(p.my, p.mx);
      this.move(p, (p.mx * sp + p.kx) * dt, (p.my * sp + p.ky) * dt);
      p.kx *= 0.85; p.ky *= 0.85;
    }

    // Geschosse
    const flying = this.shots, count = flying.length;
    const alive = flying.slice(0, count).filter(s => {
      const steps = 3;
      for (let i = 0; i < steps; i++) {
        const dx = s.vx * dt / steps, dy = s.vy * dt / steps;
        s.x += dx; s.y += dy; s.left -= Math.hypot(dx, dy);
        if (s.spread) s.size += s.spread * dt / steps;
        if (s.back && !s.returning && s.left <= 0) { s.returning = true; s.left = s.range * 2; s.hits.clear(); }
        if (s.returning) {
          const b = Math.atan2(s.owner.y - s.y, s.owner.x - s.x), v = Math.hypot(s.vx, s.vy);
          s.vx = Math.cos(b) * v; s.vy = Math.sin(b) * v;
          if (dist(s, s.owner) < 0.5) return false;
        }
        const t = this.tile(s.x, s.y);
        if (!s.returning && (t === 1 || t === 4)) {
          if (t === 1 && s.breaks) this.breakWall(s.x, s.y, 0.3);
          else if (s.bounce > 0) {
            s.bounce--;
            const hx = [1, 4].includes(this.tile(s.x, s.y - dy)), hy = [1, 4].includes(this.tile(s.x - dx, s.y));
            s.x -= dx; s.y -= dy; if (hx || !hy) s.vx *= -1; if (hy || !hx) s.vy *= -1;
            continue;
          } else return false;
        }
        for (const q of this.players) {
          if (q.dead || q.leap || q === s.owner || s.hits.has(q) || dist(s, q) > R * (q.dummy || q.big || q.mini || { size: 1 }).size + s.size) continue;
          if (q.team === s.team) {
            if (!s.heal) continue;
            q.hp = Math.min(q.maxhp, q.hp + s.heal); this.events.push({ e: 'heal', x: q.x, y: q.y, v: s.heal });
          } else {
            const k = s.grow ? 0.6 + 0.9 * (1 - s.left / s.range) : 1;
            this.damage(q, s.dmg * k, s.owner);
            if (s.steal && !s.owner.dead) s.owner.hp = Math.min(s.owner.maxhp, s.owner.hp + s.dmg * s.steal);
            if (s.slow) q.slow = s.slow;
            if (s.knock) { q.kx = s.vx / 12 * s.knock; q.ky = s.vy / 12 * s.knock; }
            if (!q.dead && q.shield <= 0) {
              if (s.poison) q.dot = { dps: s.poison * this.power(s.owner), t: 3, by: s.owner };
              if (s.pull && !q.dummy && !q.big) { const b = Math.atan2(s.owner.y - q.y, s.owner.x - q.x); q.x = s.owner.x - Math.cos(b); q.y = s.owner.y - Math.sin(b); q.stun = 0.5; if (this.blocked(q.x, q.y, R)) { q.x = s.owner.x; q.y = s.owner.y; } }
              if (s.chain) {
                const next = this.enemies(s.team).find(o => o !== q && !s.hits.has(o) && dist(o, q) < 3.5);
                if (next) this.shots.push(Object.assign({}, s, { id: nextId++, x: q.x, y: q.y, chain: s.chain - 1, hits: new Set([...s.hits, q]), left: 4, vx: (next.x - q.x) / dist(q, next) * 15, vy: (next.y - q.y) / dist(q, next) * 15 }));
              }
            }
          }
          s.hits.add(q);
          if (!s.pierce) return false;
        }
        for (const o of [...this.turrets, ...this.boxes, ...this.safes]) {
          if (o.team === s.team || s.hits.has(o) || dist(s, o) > 0.5 + s.size) continue;
          this.hitObj(o, s.dmg, s.owner); s.hits.add(o);
          if (!s.pierce) return false;
        }
        if (s.left <= 0 && (!s.back || s.returning)) return false;
      }
      return true;
    });
    this.shots = alive.concat(flying.slice(count));

    this.bombs = this.bombs.filter(b => {
      b.t += dt;
      if (b.t < b.dur) return true;
      const at = { x: b.tx, y: b.ty };
      this.events.push({ e: 'boom', x: b.tx, y: b.ty, r: b.rad });
      if (b.split) for (let i = 0; i < 6; i++) this.bullet(b.owner, i * Math.PI / 3, { x: b.tx, y: b.ty, dmg: 300, range: 2.5, speed: 10, k: 'karl' });
      for (const q of this.enemies(b.team)) if (dist(at, q) < b.rad + R) this.damage(q, b.dmg, b.owner);
      for (const o of [...this.turrets, ...this.boxes, ...this.safes]) if (o.team !== b.team && dist(at, o) < b.rad + 0.5) this.hitObj(o, b.dmg, b.owner);
      return false;
    });
    this.mines = this.mines.filter(m => {
      m.t -= dt; m.arm -= dt;
      if (m.arm > 0 || ![...this.enemies(m.team), ...this.safes.filter(o => o.team !== m.team), ...this.boxes].some(q => dist(m, q) < 0.9)) return m.t > 0;
      this.events.push({ e: 'boom', x: m.x, y: m.y, r: 1.5 });
      for (const q of this.enemies(m.team)) if (dist(m, q) < 1.5) this.damage(q, m.dmg, m.owner);
      for (const o of [...this.turrets, ...this.boxes, ...this.safes]) if (o.team !== m.team && dist(m, o) < 1.5) this.hitObj(o, m.dmg, m.owner);
      return false;
    });
    this.zones = this.zones.filter(z => {
      z.t -= dt;
      for (const q of this.players) if (!q.dead && dist(z, q) < z.r) {
        if (q.team === z.team) q.hp = Math.min(q.maxhp, q.hp + z.heal * dt);
        else if (q.shield <= 0) { q.hp -= z.dps * dt; q.lastHit = this.time; if (z.dps > 0 && DOT[z.owner.hero]) q.burn = this.burnOf(z.owner); if (q.hp <= 0) this.kill(q, z.owner); }
      }
      if (z.dps > 0) for (const o of [...this.turrets, ...this.boxes, ...this.safes]) if (o.team !== z.team && dist(z, o) < z.r) this.hitObj(o, z.dps * dt, z.owner);
      return z.t > 0;
    });
    // Tresore schiessen selbst auf Gegner in der Naehe
    for (const o of this.safes) {
      o.cd -= dt;
      const foe = this.enemies(o.team).filter(q => dist(o, q) < 7.5).sort((a, b) => dist(o, a) - dist(o, b))[0];
      if (!foe || o.cd > 0) continue;
      o.cd = 0.8;
      Object.assign(o.gun, { x: o.x, y: o.y });
      const a = Math.atan2(foe.y - o.y, foe.x - o.x);
      for (const off of [-0.14, 0, 0.14]) this.bullet(o.gun, a + off, { dmg: 160, range: 8, speed: 10, size: 0.22, k: 'turret', pierce: false });
    }
    for (const t of this.turrets) {
      t.cd -= dt; t.hp -= 35 * dt;
      if (t.fly) {
        const g = this.enemies(t.team).filter(q => this.sees(t.team, q)).sort((a, b) => dist(t, a) - dist(t, b))[0] || t.owner;
        const l = dist(t, g); if (l > 2) { t.x += (g.x - t.x) / l * 3 * dt; t.y += (g.y - t.y) / l * 3 * dt; }
      }
      const foe = this.enemies(t.team).find(q => dist(t, q) < 6 && this.sees(t.team, q));
      if (foe && t.cd <= 0) {
        t.cd = 0.6;
        this.bullet(t.owner, Math.atan2(foe.y - t.y, foe.x - t.x), { x: t.x, y: t.y, dmg: 320, range: 6.5, k: 'turret' });
      }
    }
    for (const o of [...this.turrets, ...this.boxes, ...this.safes]) if (o.burn) { o.hp -= o.burn.dps * dt; if ((o.burn.t -= dt) <= 0) o.burn = null; }
    this.turrets = this.turrets.filter(t => t.hp > 0);
    this.boxes = this.boxes.filter(b => {
      if (b.hp > 0) return true;
      this.items.push({ id: nextId++, k: 'cube', x: b.x, y: b.y });
      return false;
    });
    this.items = this.items.filter(it => {
      const p = this.players.find(q => !q.dead && !q.leap && dist(q, it) < 0.8);
      if (!p) return true;
      if (it.k === 'gem') p.gems++;
      else { p.cubes++; p.maxhp += 400; p.hp += 400; }
      this.events.push({ e: 'pick', x: it.x, y: it.y });
      return false;
    });
    this.rules(dt);
  }

  rules(dt) {
    const M = MODES[this.mode], left = M.time - this.time;
    const cmp = (a, b) => (a > b ? 0 : b > a ? 1 : -1);
    if (this.mode === 'kristall') {
      this.spawnTimer -= dt;
      const held = [0, 0];
      this.players.forEach(p => held[p.team] += p.gems);
      this.score = held;
      if (this.spawnTimer <= 0 && this.items.length + held[0] + held[1] < 30) {
        this.spawnTimer = 5;
        this.items.push({ id: nextId++, k: 'gem', x: this.W / 2 + rnd(-1.5, 1.5), y: this.H / 2 + rnd(-1.5, 1.5) });
      }
      const lead = held[0] >= 10 && held[0] > held[1] ? 0 : held[1] >= 10 && held[1] > held[0] ? 1 : -1;
      if (lead < 0) this.hold = null;
      else if (!this.hold || this.hold.team !== lead) this.hold = { team: lead, t: 15 };
      else if ((this.hold.t -= dt) <= 0) return this.finish(lead);
      if (left <= 0) return this.finish(cmp(held[0], held[1]));
    }
    if (this.mode === 'ball') {
      const b = this.ball;
      if (this.kickoff > 0) { if ((this.kickoff -= dt) <= 0) { this.players.forEach(p => this.respawn(p)); this.resetBall(); } return; }
      b.lock -= dt;
      const o = this.players.find(p => p.id === b.owner);
      if (o) { b.x = o.x + Math.cos(o.dir) * 0.5; b.y = o.y + Math.sin(o.dir) * 0.5; }
      else {
        const solid = (x, y) => [1, 4].includes(this.tile(x, y)) && !(x >= this.W / 2 - 2.5 && x <= this.W / 2 + 2.5 && (y < 0 || y >= this.H));
        if (solid(b.x + b.vx * dt, b.y)) b.vx *= -0.8; else b.x += b.vx * dt;
        if (solid(b.x, b.y + b.vy * dt)) b.vy *= -0.8; else b.y += b.vy * dt;
        b.vx *= 0.95; b.vy *= 0.95;
        if (b.lock <= 0) { const p = this.players.find(q => !q.dead && !q.leap && dist(q, b) < 0.75); if (p) b.owner = p.id; }
      }
      if (Math.abs(b.x - this.W / 2) < 2.5 && (b.y < 1 || b.y > this.H - 1)) {
        const team = b.y < 1 ? 0 : 1;
        this.score[team]++; b.owner = 0; b.vx = b.vy = 0; b.y = this.H / 2; b.x = this.W / 2;
        this.events.push({ e: 'goal', team });
        if (this.score[team] >= 2) return this.finish(team);
        this.kickoff = 2;
      }
      if (left <= 0) return this.finish(cmp(this.score[0], this.score[1]));
    }
    if (this.mode === 'knockout') {
      const alive = [0, 1].map(t => this.players.filter(p => p.team === t && !p.dead).length);
      if (this.roundPause > 0) {
        if ((this.roundPause -= dt) <= 0) { this.round++; this.time = 0; this.shots = []; this.bombs = []; this.mines = []; this.zones = []; this.turrets = []; this.players.forEach(p => this.respawn(p)); }
        return;
      }
      if (!alive[0] || !alive[1] || left <= 0) {
        const w = cmp(alive[0], alive[1]);
        if (w >= 0) this.score[w]++;
        this.events.push({ e: 'round', team: w });
        if (this.score[0] >= 2 || this.score[1] >= 2 || this.round >= 5) return this.finish(cmp(this.score[0], this.score[1]));
        this.roundPause = 3;
      }
    }
    if (this.mode === 'tresor') {
      const hp = this.safes.map(o => Math.max(0, o.hp) / o.max);
      this.score = hp.map(v => Math.ceil(v * 100));
      if (hp[0] <= 0 || hp[1] <= 0 || left <= 0) return this.finish(cmp(hp[0], hp[1]));
    }
    if (this.mode === 'kopfgeld' && left <= 0) return this.finish(cmp(this.score[0], this.score[1]));
    if (this.mode === 'abraeumen' && (left <= 0 || Math.max(...this.score) >= 8)) return this.finish(cmp(this.score[0], this.score[1]));
    if (this.mode === 'zone') {
      const z = this.hot, n = [0, 1].map(t => this.players.filter(p => p.team === t && !p.dead && dist(p, z) < z.r).length);
      if (n[0] !== n[1]) { const t = n[0] > n[1] ? 0 : 1; z.p[t] = Math.min(100, z.p[t] + dt * 1.8 * Math.min(2, Math.abs(n[0] - n[1]))); }
      this.score = z.p.map(v => Math.floor(v));
      if (z.p[0] >= 100 || z.p[1] >= 100 || left <= 0) return this.finish(cmp(this.score[0], this.score[1]));
    }
    if (this.mode === 'boss') {
      const b = this.bossUnit;
      this.spawnWave(dt);
      this.score = [Math.ceil(Math.max(0, b.hp) / b.maxhp * 100), 0];
      if (b.dead) return this.finish(0);
      if (left <= 0) return this.finish(1);
    }
    if (this.mode === 'duo') {
      this.gas = clamp((this.time - 25) * 0.11, 0, this.W / 2 - 3);
      const g = this.gas;
      for (const p of this.players) {
        if (p.dead || !(p.x < g || p.y < g || p.x > this.W - g || p.y > this.H - g)) continue;
        p.hp -= 900 * dt; p.lastHit = this.time;
        if (p.hp <= 0) this.kill(p, null);
      }
      // Ein Team ist raus, wenn beide liegen
      const teams = [...new Set(this.players.filter(p => !p.dead || p.dead < 100).map(p => p.team))];
      const humansIn = this.players.some(p => p.conn && teams.includes(p.team));
      if (teams.length <= 1 || left <= 0 || !humansIn) {
        const hp = t => this.players.filter(p => p.team === t && !p.dead).reduce((a, p) => a + p.hp, 0);
        teams.sort((a, b) => hp(b) - hp(a)).forEach((t, i) => this.players.forEach(p => { if (p.team === t) p.rank = i + 1; }));
        return this.finish(teams.length ? teams[0] : -1);
      }
    }
    if (this.mode === 'showdown') {
      this.gas = clamp((this.time - 25) * 0.11, 0, this.W / 2 - 3);
      const g = this.gas;
      for (const p of this.players) {
        if (p.dead || !(p.x < g || p.y < g || p.x > this.W - g || p.y > this.H - g)) continue;
        p.hp -= 900 * dt; p.lastHit = this.time;
        if (p.hp <= 0) this.kill(p, null);
      }
      const alive = this.players.filter(p => !p.dead);
      if (alive.length <= 1 || left <= 0 || !alive.some(p => p.conn)) {
        alive.sort((a, b) => b.hp - a.hp).forEach((p, i) => p.rank = i + 1);
        return this.finish(alive[0] ? alive[0].team : -1);
      }
    }
  }

  finish(winner) {
    this.state = 'over';
    this.broadcast();
    for (const p of this.humans()) {
      const result = this.mode === 'showdown' ? (p.rank <= 4 ? 'win' : 'loss') : this.mode === 'duo' ? (p.rank <= 2 ? 'win' : 'loss') : winner < 0 ? 'draw' : winner === p.team ? 'win' : 'loss';
      const trophies = this.mode === 'showdown' ? [3, 2, 1, 0, -1, -2, -2, -2][p.rank - 1] : this.mode === 'duo' ? [3, 1, -1, -2][p.rank - 1] : { win: 3, draw: 0, loss: -2 }[result];
      p.conn.send({ t: 'end', result, rank: p.rank, trophies, friend: !!this.code, stats: this.players.map(q => ({ name: q.name, hero: q.hero, team: q.team, kills: q.kills, deaths: q.deaths, id: q.id, mini: !!q.mini })).filter(q => q.team !== 9 && !q.mini), kills: p.kills });
      p.conn.room = null;
    }
    rooms.delete(this.key);
  }

  broadcast() {
    const r = v => Math.round(v * 100) / 100;
    for (const me of this.humans()) {
      // Versteckte Gegner werden gar nicht erst gesendet (kein Wallhack moeglich)
      const vis = this.players.filter(q => !q.dead && this.sees(me.team, q));
      me.conn.send({ t: 's', time: r(Math.max(0, MODES[this.mode].time - this.time)), score: this.score, gas: r(this.gas), round: this.round,
        hold: this.hold && { team: this.hold.team, t: Math.ceil(this.hold.t) },
        p: vis.map(p => [p.id, r(p.x), r(p.y), Math.round(p.hp), p.maxhp, r(p.dir), this.mode === 'kopfgeld' ? p.stars : p.gems || p.cubes, p.shield > 0 ? 1 : 0, p.leap ? r(Math.sin(Math.PI * Math.min(1, p.leap.t))) : 0, this.tile(p.x, p.y) === 2 || p.invis > 0 ? 1 : 0, p.stun > 0 ? 1 : 0, r(p.hyper || 0), r(p.gfx || 0), p.burn ? p.burn.k : 0]),
        me: { ammo: r(me.ammo), sup: Math.floor(me.sup), gad: me.hasGad ? Math.max(0, Math.ceil(20 - (this.time - (me.lastGadget ?? -99)))) : -1, hc: me.hasHyp ? Math.floor(me.hc || 0) : -1, hy: r(me.hyper || 0), dead: me.dead > 100 ? -1 : r(Math.max(0, me.dead)),
          speed: HEROES[me.hero].speed * (me.slow ? 0.55 : 1) * (me.sprint ? 1.4 : 1) * (me.hyper > 0 ? 1.2 : 1) },
        s: this.shots.map(s => [s.id, r(s.x), r(s.y), s.k, s.size, s.team]),
        b: this.bombs.map(b => [r(b.sx), r(b.sy), r(b.tx), r(b.ty), r(b.t / b.dur), b.rad, b.team]),
        mi: this.mines.filter(m => m.team === me.team).map(m => [r(m.x), r(m.y)]),
        z: this.zones.map(z => [r(z.x), r(z.y), z.r, z.team]),
        tu: this.turrets.map(t => [r(t.x), r(t.y), Math.round(t.hp), t.team, t.fly ? 1 : 0]),
        bx: this.boxes.map(b => [b.x, b.y, Math.round(b.hp)]),
        it: this.items.map(i => [r(i.x), r(i.y), i.k]),
        sf: this.safes.map(o => [o.x, o.y, Math.max(0, o.hp) / o.max, o.team]),
        hz: this.hot && [this.hot.x, this.hot.y, this.hot.r],
        ball: this.ball && [r(this.ball.x), r(this.ball.y)],
        ev: this.events });
    }
    this.events = [];
  }
}

function newPlayer(name, hero, conn) {
  return { id: nextId++, name, hero, conn, input: null, team: 0 };
}

// ---------- Nachrichten ----------
function leave(conn) {
  const room = conn.room;
  if (!room) return;
  const i = room.players.indexOf(conn.player);
  if (i >= 0) {
    if (room.state === 'lobby') room.players.splice(i, 1);
    else { conn.player.conn = null; conn.player.input = null; } // Bot uebernimmt
  }
  if (!room.humans().length) rooms.delete(room.key);
  conn.room = null;
}
function onMessage(conn, m) {
  if (m.t === 'ping') return conn.send({ t: 'pong', n: num(m.n) });
  if (m.t === 'join') {
    leave(conn);
    let mode = Object.hasOwn(MODES, m.mode) ? m.mode : 'kristall';
    const hero = Object.hasOwn(HEROES, m.hero) ? m.hero : 'nele';
    let room = null;
    if (m.how === 'join') {
      const code = String(m.room || '').replace(/\D/g, '').slice(0, 4);
      room = rooms.get('f:' + code);
      if (!room || room.state !== 'lobby') return conn.send({ t: 'error', code: 'noroom' });
      if (room.players.length >= room.max) return conn.send({ t: 'error', code: 'full' });
    } else if (m.how === 'create' && mode !== 'training') {
      let code; do code = String(Math.floor(rnd(1000, 10000))); while (rooms.has('f:' + code));
      let max = clamp(num(m.max) | 0, 2, MODES[mode].players);
      if (MODES[mode].teams === 2) max -= max % 2;
      const theme = num(m.theme) | 0;
      room = new Room('f:' + code, mode, code, max, theme >= 0 && theme < 4 ? theme : -1);
      room.together = !!m.together;
      rooms.set(room.key, room);
    } else {
      room = new Room('s:' + nextId++, mode, '');
      rooms.set(room.key, room);
    }
    conn.player = newPlayer(String(m.name || 'Spieler').replace(/[<>&]/g, '').slice(0, 12) || 'Spieler', hero, conn);
    conn.player.tr = room.code ? 0 : num(m.tr);
    conn.player.wins = clamp(num((m.allwins || {})[room.mode]) | 0, 0, 30);
    conn.player.boost = 1 + (clamp(num(m.lvl) | 0, 1, 10) - 1) * 0.08;
    conn.player.hasGad = !!m.gad; conn.player.hasHyp = !!m.hyp;
    if (room.mode === 'training') Object.assign(conn.player, { boost: 1.72, hasGad: true, hasHyp: true });
    conn.room = room; room.players.push(conn.player);
    return room.lobbyInfo();
  }
  const room = conn.room, p = conn.player;
  if (!room) return;
  if (m.t === 'leave') return leave(conn);
  if (m.t === 'go' && room.state === 'lobby' && room.players[0] === p) return room.start();
  if (room.state !== 'play') return;
  if (m.t === 'in') {
    let x = num(m.x), y = num(m.y);
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    p.input = { x, y };
  } else if (m.t === 'atk') {
    let a = num(m.a), f = clamp(num(m.f), 0, 1);
    if (m.auto) ({ a, f } = room.autoAim(p));
    room.attack(p, a, f, !!m.sup);
  } else if (m.t === 'gad') room.gadget(p);
  else if (m.t === 'hyp') room.hyper(p);
  else if (m.t === 'emo') room.events.push({ e: 'emo', id: p.id, v: clamp(num(m.v) | 0, 0, 3) });
}

return { onMessage, HEROES, TICK };
})();
