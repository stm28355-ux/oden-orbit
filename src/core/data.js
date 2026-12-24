// 具と客の表。絵は src/gfx、文は画面の側（src/ui/glossary-data.js）。
export const R_POT = 4.6;      // だしの玉の大きさ
export const R_IN = 3.7;       // 具の中心が動ける広さ
export const GAP = 1.5;        // 具どうしの間（これより近いと押しのけ合う）
export const EYE = 21;         // 玉の真ん中から目までの遠さ
export const HIT = 0.62;       // 串がかする幅
export const PULL = { r: 2.7, k: 0.46 }; // 串の跡へ寄る広さと強さ
export const EL = { min: -0.22, max: 1.05 }; // 見上げ・見下ろしの限り（ラジアン）

// team：soak しみ／hole 穴／dango だんご／grab たこ／dashi だし／mix まぜる
export const FOODS = {
  daikon:   { name: 'だいこん', fish: 0, round: 0, team: 'soak' },
  egg:      { name: 'たまご', fish: 0, round: 1, team: 'soak' },
  konnyaku: { name: 'こんにゃく', fish: 0, round: 0, team: 'mix' },
  hanpen:   { name: 'はんぺん', fish: 1, round: 0, team: 'mix', hit: 0.86 },
  tsumire:  { name: 'つみれ', fish: 1, round: 1, team: 'dango' },
  chikuwa:  { name: 'ちくわ', fish: 1, round: 0, team: 'hole' },
  tako:     { name: 'たこ足', fish: 0, round: 0, team: 'grab' },
  konbu:    { name: 'むすび昆布', fish: 0, round: 0, team: 'dashi' },
  ganmo:    { name: 'がんも', fish: 0, round: 1, team: 'dashi' },
  kinchaku: { name: 'もち巾着', fish: 0, round: 0, team: 'mix' },
  potato:   { name: 'じゃがいも', fish: 0, round: 1, team: 'soak' },
  naruto:   { name: 'なると', fish: 1, round: 0, team: 'hole' },
  // 天気で入ってくる物（少しすると溶ける。種類にも長さにも数えない）
  snow:     { name: '雪玉', junk: 1, melt: 4 },
  karashi:  { name: 'からし', junk: 1, melt: 3 },
  ice:      { name: '氷', junk: 1, melt: 6, hit: 0.7 }, // 串がここで止まる
};
// だいこんの味（しみた手番ごと）。色も同じ段で濃くなる
export const SOAK = [3, 5, 8, 12, 18, 26, 36, 48, 64];
export const EGG_SOAK = 6;     // この手番で味たまごになる（×2 → ×3）
export const HOLE = Math.cos(0.47); // ちくわの穴を通る向き（約27度まで）
export const TAKO = { r: 1.7, n: 2, max: 10 }; // 串が10になったら、もうつかまない（ないと、たこ足だけで足りる）
export const DASHI = 0.13;
export const SIP = { r: 1.7, k: 0.12 };
export const POTS = {
  plain: { name: 'いつもの鍋', bag: { daikon: 9, egg: 6, konnyaku: 5, hanpen: 5, tsumire: 3 } },
  neri: { name: '練り物の鍋', bag: { tsumire: 8, hanpen: 5, chikuwa: 5, egg: 5, konnyaku: 3, naruto: 2 } },
  imo: { name: 'こってり鍋', bag: { daikon: 7, potato: 5, kinchaku: 5, egg: 4, ganmo: 3, konnyaku: 4 } },
  umi: { name: '海の鍋', bag: { tako: 4, konbu: 4, tsumire: 6, daikon: 6, egg: 5, hanpen: 3 } },
};
// 客。wish は好みの当て方（game.js の wishOf）、mult は好みに合ったときの倍率
export const GUESTS = {
  kappa:    { name: '河童', wish: 'long', mult: 2 },
  daruma:   { name: 'だるま', wish: 'round', mult: 1.5 },
  chochin:  { name: '提灯お化け', wish: 'hot', mult: 2 },
  zashiki:  { name: '座敷わらし', wish: 'three', mult: 3 },
  neko:     { name: '化け猫', wish: 'fish', mult: 1.5 },
  kasa:     { name: '傘お化け', wish: 'above', mult: 2 },
  hitotsume:{ name: '一つ目小僧', wish: 'first', mult: 1 },
  tanuki:   { name: '化け狸', wish: 'mixed', mult: 3 },
  amanojaku:{ name: '天邪鬼', wish: 'reverse', mult: 1 },
  nurikabe: { name: 'ぬりかべ', wish: 'once', mult: 1 },
  yuki:     { name: '雪女', wish: 'fresh', mult: 1.5 },
  rokuro:   { name: 'ろくろ首', wish: 'span', mult: 2 },
  // 夜の終わりの大物
  onyudo:   { name: '大入道', wish: 'boss', mult: 1, big: 1 },
  akaoni:   { name: '赤鬼', wish: 'newlen', mult: 1, big: 1 },
  gasha:    { name: 'がしゃどくろ', wish: 'rise', mult: 1, big: 1 },
  kyubi:    { name: '九尾の狐', wish: 'nine', mult: 1, big: 1 },
};
