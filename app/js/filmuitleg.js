// Hoe je een oefening filmt. Komt een keer vanzelf, daarna vind je het onder de startknop.
import { h, K, T, Knop, Terugkop, Scherm, Rol } from './stijl.js';
import { tt } from './taal.js';
import { Figuur } from './figuur.js';

/** Wanneer je tijd loopt of een keer telt. Dit volgt de regels in regels.js: verander je daar iets, pas het dan ook hier aan. */
const LEVER = ['Je tijd loopt als je lijf en je benen recht en vlak in de lucht hangen.', 'The timer runs while your body and legs are straight and level.'], OP = ['Hang onderaan met gestrekte armen en trek je op tot je schouders bijna bij je handen zijn.', 'Start from a dead hang and pull up until your shoulders are almost at your hands.'];
const TELT = {
  HANDSTAND: ['Je tijd loopt zolang je op je handen staat met je benen omhoog.', "The timer runs while you're on your hands with your legs up."],
  EENARM: ['Je tijd loopt zodra je op een hand staat en je andere hand duidelijk van de grond is.', "The timer runs once you're on one hand and the other is clearly off the ground."],
  FRONTLEVER: LEVER, BACKLEVER: LEVER,
  TUCKLEVER: ['Je tijd loopt als je rug vlak hangt en je knieën ingetrokken zijn.', 'The timer runs while your back is level and your knees are tucked.'],
  LSIT: ['Je tijd loopt als je armen gestrekt zijn en je benen vooruit zweven. Een voet op de grond telt niet.', "The timer runs while your arms are locked and your legs are off the ground in front of you. A foot on the ground doesn't count."],
  VSIT: ['Je tijd loopt als je armen gestrekt zijn en je voeten duidelijk hoger zijn dan je heupen.', 'The timer runs while your arms are locked and your feet are clearly above your hips.'],
  TUCKPLANCHE: ['Je tijd loopt als je op gestrekte armen steunt, met je knieën ingetrokken en je voeten van de grond.', "The timer runs while you're on straight arms with your knees tucked and your feet off the ground."],
  PLANCHE: ['Je tijd loopt als je op gestrekte armen steunt en je hele lijf vlak boven de grond zweeft.', "The timer runs while you're on straight arms and your whole body is level above the ground."],
  ELBOWLEVER: ['Je tijd loopt als je op gebogen armen steunt en je lijf recht en vlak zweeft.', "The timer runs while you're on bent arms and your body is straight and level."],
  PLANK: ['Je tijd loopt als je schouders, heupen en voeten op een rechte lijn liggen.', 'The timer runs while your shoulders, hips and feet form a straight line.'],
  HUMANFLAG: ['Je tijd loopt als je lijf vlak opzij van de paal hangt, met een hand hoog en een hand laag.', 'The timer runs while your body is level beside the pole, one hand high and one hand low.'],
  PULLUP: OP, CHINUP: OP,
  MUSCLEUP: ['Begin hangend en kom boven de stang uit, tot je armen gestrekt zijn.', 'Start hanging and get above the bar until your arms are locked out.'],
  LEGRAISE: ['Laat je benen onderaan hangen en hef je voeten bijna tot de hoogte van je heupen.', 'Let your legs hang at the bottom, then raise your feet almost to hip height.'],
  DIP: ['Buig je armen onderaan tot ongeveer een rechte hoek en strek ze bovenaan helemaal.', 'Bend your arms to about 90 degrees at the bottom and lock them out at the top.'],
  PUSHUP: ['Buig je armen onderaan en strek ze bovenaan helemaal.', 'Bend your arms at the bottom and lock them out at the top.'],
  SQUAT: ['Zak tot je dijen bijna vlak zijn en kom weer helemaal recht.', 'Go down until your thighs are almost level, then stand all the way up.'],
  PISTOL: ['Zak op een been tot je dij bijna vlak is, met je andere voet van de grond, en kom weer recht.', 'Go down on one leg until your thigh is almost level, with the other foot off the ground, then stand back up.'],
  HSPU: ['Buig je armen onderaan tot je hoofd bijna de grond raakt en strek ze bovenaan helemaal.', 'Bend your arms until your head almost touches the ground and lock them out at the top.'],
};
export const wanneer = (o) => tt(...TELT[o.id]);
export function filmtip(o) {
  const liggend = o.ruimte === 'BREEDTE';
  return [
    [!liggend ? tt('Zet je telefoon rechtop', 'Stand your phone upright') : o.hangend ? tt('Zet je telefoon op zijn kant', 'Turn your phone on its side') : tt('Leg je telefoon laag en op zijn kant', 'Place your phone low and on its side'),
      o.id === 'HUMANFLAG' ? tt('Film recht op de paal, zodat je lijf in de breedte op beeld komt.', 'Film straight at the pole, so your body fills the width of the frame.') : o.enkelOpzij ? tt('Film van opzij. Van voren kan de app niet tellen.', "Film from the side. The app can't count from the front.") : o.opzij ? tt('Film van opzij, dan tellen we het best.', 'Film from the side for the most accurate count.') : tt('Van voren of van opzij, allebei goed.', 'From the front or the side, both work.')],
    [tt('Handen en voeten in beeld', 'Hands and feet in the frame'), o.ruimte === 'HOOGTE' ? tt('Ook als je benen omhoog zijn. Zet hem dus ver genoeg.', 'Even with your legs up, so place it far enough away.') : o.hangend ? tt('Ook als je hangt. Je hoort het als je er helemaal op staat.', "Even while hanging. You'll hear it when you're fully in the frame.") : tt('Je hoort het als je er helemaal op staat.', "You'll hear it when you're fully in the frame.")],
    [tt('Wanneer telt het?', 'When does it count?'), wanneer(o)],
  ];
}
export function Filmuitleg({ oefening: o, terug }) {
  const vak = `height:210px;border-radius:4px;background:${K.vlak};position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden`, onder = (t) => T(t, { m: 14, k: K.stof, d: 600 }, 'padding-top:8px'), breed = o.ruimte === 'BREEDTE';
  return Scherm(Terugkop(tt('Zo film je dit', 'How to film this'), terug), Rol('padding:0 20px', T(o.naam, { d: 600 }, 'padding-bottom:10px'),
    h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px' }, h('div', {}, h('div', { style: vak }, h('div', { style: `width:${breed ? 147 : 96}px;height:${breed ? 92 : 172}px;border-radius:10px;background:${K.beton};border:3px solid ${K.krijt};display:flex;align-items:center;justify-content:center` }, Figuur(o, 80, '', K.krijt, K.beton))), onder(tt('Zo sta je in beeld', 'You in the frame'))),
      h('div', {}, h('div', { style: vak }, Bovenaf(breed), T(tt('3 meter, ', '3 metres, ') + (o.id === 'HUMANFLAG' ? tt('ervoor', 'in front') : o.opzij ? tt('naast je', 'beside you') : tt('voor of naast je', 'front or side')), { m: 14, d: 600, mid: true, vast: true, een: true }, 'position:absolute;left:0;right:0;bottom:10px')), onder(tt('Zo staat je telefoon', 'Your phone')))),
    filmtip(o).map(([kop, zin]) => [T(kop, { d: 600 }, 'padding:18px 0 2px'), T(zin, { m: 15, k: K.stof })])), Knop(tt('Begrepen', 'Got it'), terug, 'margin:12px 20px 22px;width:auto'));
}
/** Van bovenaf gezien: jij, je telefoon en wat de camera ziet. Van opzij gefilmd lig of sta je in de breedte, van voren zie je je schouders. */
function Bovenaf(breed) {
  const half = breed ? 50 : 25, b = breed ? 18 : 11;
  return h('svg', { viewBox: '-80 0 160 210', 'aria-hidden': 'true', style: 'height:210px;width:160px;flex:none' }, h('rect', { x: -half, y: 45, width: half * 2, height: 14, rx: 7, fill: K.krijt }), h('circle', { cx: breed ? -half - 6 : 0, cy: 52, r: 10, fill: K.krijt }),
    [-1, 1].map((k) => h('path', { d: `M0 164L${k * 40} 72`, stroke: K.stof, 'stroke-width': 1.5, 'stroke-dasharray': '5 5' })), h('rect', { x: -b, y: 164, width: b * 2, height: 8, rx: 3, fill: K.geel }));
}
