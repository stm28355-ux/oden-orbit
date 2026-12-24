// 名物串：決まった刺し方の発見。a は打った串（aim の結果）、s は打つ前の state
const n = (a, k) => a.seq.filter((h) => h.k === k);
export const FEATS = [
  { id: 'dango', name: 'だんご三兄弟', hint: 'つみれを1本に3つ', ok: (a) => n(a, 'tsumire').length >= 3 },
  { id: 'hole2', name: '穴から穴へ', hint: 'ちくわの穴を2つ通す', ok: (a) => a.seq.filter((h) => h.hole).length >= 2 },
  { id: 'taco', name: 'つかみ取り', hint: 'たこ足が4つ以上つかむ', ok: (a) => a.seq.filter((h) => h.grabbed).length >= 4 },
  { id: 'ten', name: '十のならび', hint: '1本に10の具', ok: (a) => a.seq.length >= 10 },
  { id: 'seven', name: '七色の串', hint: 'ちがう具を7種類', ok: (a) => a.kinds >= 7 },
  { id: 'ajitama', name: '味たま三つ', hint: 'しみたたまごを3つ', ok: (a) => n(a, 'egg').filter((h) => h.age >= 6).length >= 3 },
  { id: 'shimi', name: 'しみしみ大根', hint: '一番濃いだいこんを刺す', ok: (a) => n(a, 'daikon').some((h) => h.age >= 8) },
  { id: 'uzu', name: 'うずまき返し', hint: 'なるとで10倍以上にする', ok: (a) => a.steps.some((x) => x.op.t === 'echo' && x.op.from > 0 && x.v >= x.op.from * 10) },
  { id: 'mane', name: 'まねのまね', hint: 'こんにゃくを2つ続けて', ok: (a) => a.steps.some((x, i) => x.k === 'konnyaku' && a.steps[i - 1]?.k === 'konnyaku' && i > 1) },
  { id: 'purse', name: 'ふくぶくろ', hint: 'もち巾着を1本に2つ', ok: (a) => n(a, 'kinchaku').length >= 2 },
  { id: 'imo', name: 'ほくほくの一番', hint: '入れたてのじゃがいもを刺す', ok: (a) => n(a, 'potato').some((h) => h.age === 0) },
  { id: 'ganmo', name: '汁だくがんも', hint: '味を200以上吸ったがんもを刺す', ok: (a) => n(a, 'ganmo').some((h) => (h.sip ?? 0) >= 200) },
  { id: 'dashi', name: '昆布の二枚重ね', hint: 'むすび昆布を1本に2つ', ok: (a) => n(a, 'konbu').length >= 2 },
  { id: 'kara', name: 'つんと来る', hint: 'からしを取って500以上', ok: (a) => n(a, 'karashi').length > 0 && a.total >= 500 },
  { id: 'yukimi', name: '雪見串', hint: '雪玉ごと刺して500以上', ok: (a) => n(a, 'snow').length > 0 && a.total >= 500 },
  { id: 'iced', name: '氷どめ', hint: '氷で止めて3倍以上の好みに合わせる', ok: (a) => a.seq.at(-1).k === 'ice' && a.wish.x >= 3 },
  { id: 'alone', name: 'ひとつ勝負', hint: '具1つだけで客を満腹に', ok: (a) => a.seq.length === 1 && a.guest && a.total >= a.guest.hp },
  { id: 'k1', name: '千の味', hint: '1本で1,000', ok: (a) => a.total >= 1000 },
  { id: 'k10', name: '万の味', hint: '1本で10,000', ok: (a) => a.total >= 10000 },
  { id: 'k1000', name: '百万の味', hint: '1本で1,000,000', ok: (a) => a.total >= 1000000 },
  { id: 'tails', name: '尾を四つ', hint: '九尾の好みを一度に4つ', ok: (a) => (a.wish.got?.length ?? 0) >= 4 },
];
export const newFeats = (a, have) => FEATS.filter((f) => !have[f.id] && f.ok(a));
