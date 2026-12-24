// 夜の表。turns：大物が来るまでの串、hp：客の腹の始め、grow：1手番ごとの増え方、pat：客が待つ手番、big：最後の大物、boss：その腹
// sky：天気。hot 強火（倍の速さでしみる・くずれる）／snow 雪玉／karashi からし／ice 氷（串が止まる）
const g1 = ['tsumire', 'chikuwa', 'kinchaku', '+dashi', 'chikuwa', 'tsumire', 'kinchaku', '+stick'];
const g2 = ['tako', 'konbu', 'tsumire', 'chikuwa', 'kinchaku', 'tako', 'konbu', '+dashi', '+stick'];
const g3 = ['potato', 'ganmo', 'chikuwa', 'kinchaku', 'daikon', 'egg', 'konbu', '+dashi', '+stick', 'tako'];
const g4 = ['naruto', 'chikuwa', 'naruto', 'kinchaku', 'tsumire', 'ganmo', 'konnyaku', '+dashi', '+stick', 'tako'];
const g5 = ['tako', 'konbu', 'tsumire', 'chikuwa', 'kinchaku', 'potato', 'ganmo', 'naruto', 'egg', '+dashi', '+stick'];
export const NIGHTS = [
  { id: 'n1', pot: 'plain', name: '一の夜', turns: 12, bossTurns: 4, pat: 6, hp: 28, grow: 1.2, big: 'onyudo', boss: 600, sky: [], guests: ['daruma', 'zashiki', 'kappa'], gifts: g1, start: [{ id: 'daruma', gift: 'chikuwa' }, { id: 'zashiki', gift: 'kinchaku' }, { id: 'kappa', gift: 'tsumire' }] },
  { id: 'n2', pot: 'umi', name: '二の夜', turns: 15, bossTurns: 5, pat: 6, hp: 32, grow: 1.18, big: 'akaoni', boss: 6000, sky: [], guests: ['neko', 'chochin', 'kasa', 'kappa', 'daruma'], gifts: g2 },
  { id: 'n3', pot: 'imo', name: '三の夜', turns: 16, bossTurns: 5, pat: 6, hp: 40, grow: 1.2, big: 'onyudo', boss: 5500, sky: ['hot'], guests: ['tanuki', 'hitotsume', 'chochin', 'zashiki', 'neko'], gifts: g3 },
  { id: 'n4', pot: 'plain', name: '四の夜', turns: 17, bossTurns: 5, pat: 6, hp: 40, grow: 1.18, big: 'gasha', boss: 2300, sky: ['snow'], guests: ['yuki', 'amanojaku', 'kasa', 'tanuki', 'kappa'], gifts: g4 },
  { id: 'n5', pot: 'neri', name: '五の夜', turns: 18, bossTurns: 5, pat: 6, hp: 44, grow: 1.19, big: 'akaoni', boss: 3700, sky: ['karashi'], guests: ['rokuro', 'nurikabe', 'hitotsume', 'yuki', 'daruma', 'neko'], gifts: g5 },
  { id: 'n6', pot: 'imo', name: '六の夜', turns: 20, bossTurns: 6, pat: 6, hp: 44, grow: 1.19, big: 'kyubi', boss: 14000, sky: ['ice', 'karashi'], guests: ['rokuro', 'nurikabe', 'amanojaku', 'tanuki', 'chochin', 'zashiki', 'kasa', 'hitotsume'], gifts: g5 },
];
// 終わりのない夜。勝つたびに深く（level）なる
NIGHTS.push({ id: 'n7', name: '百鬼夜行', pot: 'plain', turns: 20, bossTurns: 6, pat: 6, hp: 46, grow: 1.2, big: ['gasha', 'akaoni', 'kyubi', 'onyudo'], boss: 12000, bosses: { gasha: 4200, akaoni: 7500, kyubi: 14000, onyudo: 8000 }, sky: ['hot', 'snow', 'karashi', 'ice'], skies: 2, guests: ['kappa', 'daruma', 'chochin', 'zashiki', 'neko', 'kasa', 'hitotsume', 'tanuki', 'amanojaku', 'nurikabe', 'yuki', 'rokuro'], gifts: g5, endless: true });
