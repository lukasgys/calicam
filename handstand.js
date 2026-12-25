// Het getekende voorbeeld op de website: een mannetje gaat in handstand en de tijd loopt mee. Het lijf is dat van de beginanimatie in de app.
(() => {
  const { sin, cos, exp, sqrt, max, min, hypot, atan2, acos, abs, PI, floor } = Math, RONDJE = 2 * PI, GRAAD = PI / 180;
  const tussen = (a, b, t) => a + (b - a) * t, deel = (t, a, b) => min(1, max(0, (t - a) / (b - a))), zacht = (t) => t * t * t * (t * (6 * t - 15) + 10), Pt = (x, y) => ({ x, y });
  /** Naar boven is 0 graden, naar rechts 90. De grond ligt op hoogte 0. */
  const wijs = (g, l) => Pt(sin(g * GRAAD) * l, cos(g * GRAAD) * l), plus = (a, b) => Pt(a.x + b.x, a.y + b.y), meng = (a, b, t) => Pt(tussen(a.x, b.x, t), tussen(a.y, b.y, t));

  // Wat er wanneer gebeurt, in seconden
  const RAAK = 1.62, STAAT = 2.62, KANTELT = 9.0, NEER = 9.62, LOS = 9.95, DUUR = 12.6;
  /** De klok loopt zolang je benen omhoog zijn. */
  const KLOK = [STAAT, KANTELT + .16], ARM = 25.1, ROMP = 24, BEEN = 37.1, HAND = 13;
  const SPOOR = {
    // heup terwijl je op je voeten staat
    x: [[0, -31], [.5, -31], [1.05, -28], [RAAK, -19.5], [2.2, -14], [9.3, -14], [NEER, -17], [LOS, -20.5], [10.5, -28], [11.1, -31.4], [11.6, -31], [DUUR, -31]],
    y: [[0, 41.2], [.3, 40.2], [.75, 41.4], [1.15, 36.4], [RAAK, 31], [2.2, 32], [9.3, 33], [NEER, 32.5], [LOS, 30.5], [10.45, 35.2], [11, 41.4], [11.5, 41.2], [DUUR, 41.2]],
    // waar je schouders heen wijzen, gezien vanaf je heup
    romp: [[0, 2], [.45, 0], [.85, -3], [1.2, 34], [RAAK, 107], [2.0, 146], [2.45, 178], [2.8, 181], [3.4, 179.4], [8.1, 180], [8.6, 182.5], [9.0, 177], [9.35, 152], [NEER, 128], [LOS, 101], [10.4, 45], [10.95, 5], [11.4, -1], [11.9, 2], [DUUR, 2]],
    // hoe ver je schouders voorbij je handen leunen
    leun: [[0, -26], [RAAK, -26], [1.95, -13], [2.4, 1.2], [2.9, -.4], [8.1, 0], [8.6, 3], [9.0, 1], [9.4, -9], [LOS, -27], [DUUR, -27]],
    // armen als ze los zijn
    arm: [[0, 168], [.2, 168], [.8, 12], [1.15, 40], [RAAK, 154], [LOS, 152], [10.35, 118], [10.8, 60], [11.2, 14], [11.75, 20], [12.45, 168], [DUUR, 168]],
    arm2: [[0, 174], [.25, 174], [.85, 8], [1.18, 36], [RAAK, 154], [LOS, 152], [10.35, 132], [10.8, 78], [11.2, 6], [11.75, 12], [12.5, 174], [DUUR, 174]],
    // het been dat eerst omhoog zwaait, en het been dat afduwt
    zwaai: [[0, -180], [1.2, -166], [RAAK, -108], [1.95, -48], [2.35, -2], [2.62, 5], [3.05, -1], [3.5, 0], [8.0, 0], [8.45, 9], [8.8, 4], [9.1, -10], [9.5, -48], [NEER + .12, -80], [10.15, -140], [10.45, -170], [DUUR, -180]],
    duw: [[0, -180], [RAAK, -180], [1.85, -143], [2.2, -72], [2.5, -10], [2.8, 1.5], [3.2, -1.5], [3.6, 0], [8.0, 0], [8.4, 5], [8.72, -6], [8.95, -24], [9.3, -92], [NEER, -160], [DUUR, -180]],
    zwaaiLang: [[0, 1], [1.2, .97], [RAAK, .86], [1.85, .88], [2.5, 1.08], [8.2, 1.08], [8.8, .97], [9.35, .92], [NEER, .84], [10.1, .86], [DUUR, 1]],
    duwLang: [[0, 1], [1.7, .97], [1.95, .84], [2.25, .78], [2.6, 1], [2.85, 1.08], [8.1, 1.08], [8.6, .9], [9.1, .82], [NEER, .9], [DUUR, 1]],
    // waar de voeten staan
    duwVoet: [[0, -30], [.72, -30], [1.18, -21], [NEER, -25], [10.75, -25], [11.2, -30], [DUUR, -30]],
    duwHoog: [[0, 0], [.72, 0], [.95, 5], [1.18, 0], [10.75, 0], [10.97, 3.2], [11.2, 0], [DUUR, 0]],
  };
  /** Vloeiend door alle punten, zonder erover te schieten. */
  function op(k, t) {
    let i = 0; while (i < k.length - 2 && t >= k[i + 1][0]) i++;
    const a = k[i], b = k[i + 1], h = b[0] - a[0], u = deel(t, a[0], b[0]);
    const helling = (p, q, r) => { if (!p || !r) return 0; const v = (q[1] - p[1]) / (q[0] - p[0]), w = (r[1] - q[1]) / (r[0] - q[0]); return v * w <= 0 ? 0 : 2 * v * w / (v + w); };
    return a[1] * (1 + 2 * u) * (1 - u) ** 2 + helling(k[i - 1], a, b) * h * u * (1 - u) ** 2 + b[1] * u * u * (3 - 2 * u) + helling(a, b, k[i + 2]) * h * u * u * (u - 1);
  }
  const VOET = 2.7, POLS = 2, venster = (t, a, b, c, d) => zacht(deel(t, a, b)) * (1 - zacht(deel(t, c, d)));
  /** Heup x en y, romp, hand, andere hand, zwaaivoet, duwvoet, en hoe plat alles op de grond ligt. */
  function ruw(t) {
    const w = (n) => op(SPOOR[n], t), staat = venster(t, 2.5, 3.6, 7.6, 8.4), wieg = staat * (sin(t * 2.1) * 1.1 + sin(t * 3.7 + 1) * .55);
    const romp = w('romp') + wieg * .5, vast = venster(t, RAAK - .24, RAAK + .04, LOS, LOS + .24), steun = venster(t, RAAK - .22, RAAK + .16, NEER, LOS + .1);
    // op je handen volgt je heup uit je armen, op je voeten andersom
    const schouder = plus(Pt(HAND, POLS), wijs(w('leun') - wieg * .35, ARM)), opHand = plus(schouder, wijs(romp + 180, ROMP)), heup = meng(Pt(w('x'), w('y') + sin(t * 2.6) * .16 * (1 - steun)), opHand, steun);
    const s = plus(heup, wijs(romp, ROMP)), hand = (n) => meng(plus(s, wijs(w(n), 24.9)), Pt(HAND + (n === 'arm2' ? 1.6 : 0), POLS), vast);
    const zwaaiGrond = 1 - venster(t, 1.3, 1.52, 10.12, 10.42), duwGrond = 1 - venster(t, RAAK + .04, RAAK + .26, NEER - .3, NEER + .02);
    const been = (n, grond, plek) => meng(plus(heup, wijs(w(n) + wieg * (n === 'duw' ? 1.15 : .8), BEEN * w(n + 'Lang'))), plek, grond);
    const a = hand('arm'), b = hand('arm2'), z = been('zwaai', zwaaiGrond, Pt(-34, VOET)), d = been('duw', duwGrond, Pt(w('duwVoet'), VOET + w('duwHoog')));
    return [heup.x, heup.y, romp, a.x, a.y, b.x, b.y, z.x, z.y, d.x, d.y, 1 - venster(t, 1.12, 1.4, 10.2, 10.5), 1 - venster(t, RAAK - .1, RAAK + .22, NEER - .22, NEER + .08), vast];
  }
  let tabel = null;
  /** Alles een keer uitgerekend en licht gladgestreken, dan tekent het vlot. De beweging loopt rond. */
  function bereid() {
    if (tabel) return tabel;
    const n = DUUR * 100, los = Array.from({ length: n }, (_, i) => ruw(i / 100)), zeef = Array.from({ length: 9 }, (_, i) => exp(-((i - 4) ** 2) / 7)), som = zeef.reduce((a, b) => a + b);
    return tabel = los.map((_, i) => los[0].map((__, k) => zeef.reduce((s, z, j) => s + los[(i + j - 4 + n) % n][k] * z, 0) / som));
  }
  function knik(a, b, l1, l2, kant) {
    const d = hypot(b.x - a.x, b.y - a.y) || 1, lang = l1 + l2, vrij = lang * .95, m = d < vrij ? d : vrij + (lang - vrij) * (1 - exp(-(d - vrij) / (lang - vrij))) * .998;
    const dx = (b.x - a.x) / d, dy = (b.y - a.y) / d, x = (l1 * l1 - l2 * l2 + m * m) / (2 * m), y = sqrt(max(0, l1 * l1 - x * x)) * kant;
    return [Pt(a.x + dx * x - dy * y, a.y + dy * x + dx * y), Pt(a.x + dx * m, a.y + dy * m)];
  }
  // draait altijd dezelfde kant op, anders klapt een voet onderweg om
  const om = (a) => ((a % RONDJE) + RONDJE) % RONDJE, zachtMax = (a, b, k) => (b - a > 20 * k ? b : a + k * Math.log(1 + exp((b - a) / k)));
  function lijf(t) {
    const tab = bereid(), n = tab.length, plaats = ((t % DUUR + DUUR) % DUUR) * 100, i = floor(plaats) % n, q = tab[i].map((v, k) => tussen(v, tab[(i + 1) % n][k], plaats - floor(plaats)));
    const heup = Pt(q[0], q[1]), schouder = plus(heup, wijs(q[2], ROMP)), top = wijs(q[2], 1), kop = Pt(schouder.x + top.x * 11 + top.y * 1.4, schouder.y + top.y * 11 - top.x * 1.4);
    const eind = (a, b, plat, lang) => { const r = atan2(b.y - a.y, b.x - a.x), g = r + om(-.12 - r) * plat; return Pt(b.x + cos(g) * lang, zachtMax(1, b.y + sin(g) * lang, .5)); };
    const been = (v, plat) => { const [knie, enkel] = knik(heup, Pt(v.x, max(VOET, v.y)), 18.8, 18.4, 1); return [heup, knie, enkel, eind(knie, enkel, plat, 6.6)]; };
    const arm = (v) => { const [elleboog, pols] = knik(schouder, v, 12.6, 12.6, -1); return [schouder, elleboog, pols, eind(elleboog, pols, q[13], 5.2)]; };
    return { kop, romp: [schouder, meng(schouder, heup, .5), heup], arm: arm(Pt(q[3], q[4])), arm2: arm(Pt(q[5], q[6])), zwaai: been(Pt(q[7], q[8]), q[11]), duw: been(Pt(q[9], q[10]), q[12]) };
  }
  const dik = (s) => s.split('|').map((x) => x.split(' ').map(Number));
  const dikRomp = dik('0 0 5.1|0 .45 5.7|1 0 4.5|1 .6 4.6|1 1 4.7'), dikBeen = dik('0 0 4.7|0 .3 4.9|0 .75 3.7|1 0 3.25|1 .3 3.6|1 .7 2.4|1 1 1.85|2 .25 2|2 .65 1.7|2 1 1.05'), dikArm = dik('0 0 3.7|0 .25 3.6|0 .6 2.9|1 0 2.35|1 .25 2.7|1 .7 1.95|1 1 1.6|2 .5 1.6|2 1 1.05');

  const B = 390, H = 844, PANEEL = 686, GROND = 606, MAAT = 4.1, MIDDEN = 197;
  const WOORD = { nl: { ga: 'Ga maar', zie: 'Ik zie je. Begin maar.', klaar: 'Bewaard, dit is je record', komma: ',', tel: 'Nul Een Twee Drie Vier Vijf Zes Zeven Acht Negen'.split(' ') }, en: { ga: 'Go', zie: 'I see you. Go ahead.', klaar: 'Saved, new PR', komma: '.', tel: 'Zero One Two Three Four Five Six Seven Eight Nine'.split(' ') } };
  const plek = (p) => Pt(MIDDEN + (p.x + 12) * MAAT, GROND - p.y * MAAT), kleur = (a, b, t) => `rgb(${a.map((x, i) => tussen(x, b[i], t) | 0).join(',')})`, beton = [29, 34, 36], blauw = [31, 95, 224], geel = [244, 196, 48];

  function teken(c, t, w) {
    t = (t % DUUR + DUUR) % DUUR; const l = lijf(t), bol = (p, r) => { c.beginPath(); c.arc(p.x, p.y, max(0, r), 0, RONDJE); c.fill(); };
    const lid = (q, dikte, extra = 0) => { let v = null; for (const [b, u, straal] of dikte) { const p = plek(meng(q[b], q[b + 1], u)), r = (straal + extra) * MAAT; bol(p, r); if (v) { const d = hypot(p.x - v.p.x, p.y - v.p.y); if (d > abs(r - v.r) + .01) { const g = atan2(p.y - v.p.y, p.x - v.p.x), k = acos((v.r - r) / d); c.beginPath(); c.moveTo(v.p.x + cos(g + k) * v.r, v.p.y + sin(g + k) * v.r); c.lineTo(p.x + cos(g + k) * r, p.y + sin(g + k) * r); c.lineTo(p.x + cos(g - k) * r, p.y + sin(g - k) * r); c.lineTo(v.p.x + cos(g - k) * v.r, v.p.y + sin(g - k) * v.r); c.closePath(); c.fill(); } } v = { p, r }; } };
    // een rustig trainingspark: muur, grond en een baar
    c.fillStyle = '#39454a'; c.fillRect(0, 0, B, PANEEL); c.fillStyle = '#445157'; for (const x of [46, 318]) c.fillRect(x, 150, 9, GROND - 34 - 150); c.fillRect(36, 150, 301, 8);
    c.fillStyle = '#56636a'; c.fillRect(0, GROND - 34, B, PANEEL - GROND + 34);
    // schaduw onder wat de grond raakt of er vlak boven hangt
    const punten = [...l.arm, ...l.zwaai, ...l.duw, l.kop, ...l.romp].map((p) => [plek(p).x, zacht(1 - deel(p.y, 0, 40))]), hart = punten.reduce((n, [x, g]) => n + x * g, 0) / punten.reduce((n, [, g]) => n + g, 0), rek = punten.map(([x, g]) => hart + (x - hart) * g), links = min(...rek), rechts = max(...rek); c.fillStyle = 'rgba(18,21,22,.28)'; c.beginPath(); c.ellipse((links + rechts) / 2, GROND + 5, (rechts - links) / 2 + 12, 7, 0, 0, RONDJE); c.fill();
    const wit = '#eff0ea', ver = '#aab3b1', rand = '#39454a', snij = (q, d) => { c.fillStyle = rand; lid(q, d.slice(2), .7); };
    c.fillStyle = ver; lid(l.arm2, dikArm); lid(l.zwaai, dikBeen); snij(l.duw, dikBeen);
    c.fillStyle = wit; c.strokeStyle = wit; c.lineCap = 'round'; c.lineWidth = 5.2 * MAAT; const n = plek(l.romp[0]), k = plek(l.kop); c.beginPath(); c.moveTo(n.x, n.y); c.lineTo(k.x, k.y); c.stroke();
    lid(l.duw, dikBeen); lid(l.romp, dikRomp); bol(k, 6.4 * MAAT); snij(l.arm, dikArm); c.fillStyle = wit; lid(l.arm, dikArm);
    // het vak onderaan, zoals in de app
    const aan = deel(t, KLOK[0], KLOK[0] + .16), stil = deel(t, KLOK[1] + .5, KLOK[1] + .68), weg = deel(t, DUUR - .2, DUUR), telt = t >= KLOK[0] && t < KLOK[1] + .5, klaar = t >= KLOK[1] + .5;
    c.fillStyle = weg > 0 ? kleur(geel, beton, weg) : klaar ? kleur(blauw, geel, stil) : kleur(beton, blauw, aan); c.fillRect(0, PANEEL, B, H - PANEEL);
    const schrijf = (s, x, y, font, k2) => { c.font = font; c.fillStyle = k2; c.fillText(s, x, y); }, tijd = max(0, min(t, KLOK[1]) - KLOK[0]), inkt = '#1b1e20'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    if (telt || (klaar && weg < .5)) {
      const s = (floor(tijd * 10 + 1e-6) / 10).toFixed(1), f = '800 condensed 92px Archivo, sans-serif', k2 = klaar ? inkt : '#fff'; let x = 20; c.font = f; const cijfer = c.measureText('0').width; for (const g of s) { if (g === '.') { schrijf(w.komma, x, PANEEL + 96, f, k2); x += c.measureText(w.komma).width; } else { c.font = f; schrijf(g, x + (cijfer - c.measureText(g).width) / 2, PANEEL + 96, f, k2); x += cijfer; } }
      if (klaar) schrijf(w.klaar, 22, PANEEL + 134, '500 18px Archivo, sans-serif', inkt);
      else { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(24, PANEEL + 125); c.lineTo(28, PANEEL + 125); c.lineTo(34, PANEEL + 120); c.lineTo(34, PANEEL + 136); c.lineTo(28, PANEEL + 131); c.lineTo(24, PANEEL + 131); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.8; for (const r of [4.5, 8.5]) { c.beginPath(); c.arc(34.5, PANEEL + 128, r, -.8, .8); c.stroke(); } schrijf(w.tel[floor(tijd + 1e-6)], 52, PANEEL + 134, '500 18px Archivo, sans-serif', '#fff'); }
    } else { schrijf(w.ga, 20, PANEEL + 78, '800 condensed 48px Archivo, sans-serif', '#eff0ea'); schrijf(w.zie, 21, PANEEL + 112, '500 18px Archivo, sans-serif', '#bac2bf'); }
    c.fillStyle = '#eff0ea'; bol(Pt(324, PANEEL + 77), 46); c.textAlign = 'center'; schrijf('Stop', 324, PANEEL + 84, '700 20px Archivo, sans-serif', inkt);
  }

  const doek = document.querySelector('canvas.demo'), knop = document.querySelector('.pauze'); if (!doek) return;
  const c = doek.getContext('2d'), w = WOORD[document.documentElement.lang] || WOORD.nl, pauze = knop.textContent, STIL = 7.3;
  let t = STIL, vorig = 0, id = 0, zelf = matchMedia('(prefers-reduced-motion:reduce)').matches, zicht = false, eerste = true;
  const toon = (u) => { const m = min(3, devicePixelRatio || 1) * doek.clientWidth / B, b = Math.round(B * m); if (b && doek.width !== b) { doek.width = b; doek.height = Math.round(H * m); } c.setTransform(doek.width / B, 0, 0, doek.height / H, 0, 0); teken(c, u, w); };
  const beeld = (nu) => { if (vorig) t += min(.05, (nu - vorig) / 1000); vorig = nu; toon(t); id = requestAnimationFrame(beeld); };
  const zet = () => { const loopt = zicht && !zelf; if (loopt && !id) { if (eerste) { t = 0; eerste = false; } vorig = 0; id = requestAnimationFrame(beeld); } if (!loopt && id) { cancelAnimationFrame(id); id = 0; } knop.textContent = zelf ? knop.dataset.speel : pauze; };
  doek.op = (u) => { zelf = true; zet(); t = u; toon(u); }; doek.lijf = lijf; doek.duur = DUUR; doek.klok = KLOK;
  knop.hidden = false; knop.onclick = () => { zelf = !zelf; zet(); }; addEventListener('resize', () => { if (!id) toon(t); });
  Promise.race([Promise.all(['800 condensed 92px Archivo', '500 18px Archivo'].map((f) => document.fonts.load(f, 'Ga 0,9'))), new Promise((k) => setTimeout(k, 2500))]).catch(() => {}).then(() => { toon(t); new IntersectionObserver(([e]) => { zicht = e.isIntersecting; zet(); }, { threshold: .4 }).observe(doek); });
})();
