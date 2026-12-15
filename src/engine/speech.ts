// AST → spoken text in English or Bahasa Indonesia.
// Verbose always speaks explicit boundaries ("start fraction … end fraction"), so two different
// equations never sound the same. Brief drops boundaries only where the structure stays unambiguous.
// Indonesian vocabulary follows MathCAT's Indonesian rules (pecahan … per … akhir pecahan, kuadrat,
// kubik, pangkat … akhir eksponen, akar kuadrat, negatif) so learners hear the same words in NVDA.
import type { Lang, MathNode, Role, SpeechOptions } from './types'
import { getNode, isAtomic, pathNodes } from './tree'

interface Words {
  plus: string
  minus: string
  times: string
  dividedBy: string
  rel: Record<string, string>
  negative: string
  openParen: string
  closeParen: string
  openBracket: string
  closeBracket: string
  startFrac: string
  briefFrac: string
  over: string
  endFrac: string
  briefEndFrac: string
  squared: string
  cubed: string
  toThePower: string
  toThe: string
  endPower: string
  sqrtOf: string
  root: string
  endRoot: string
  pi: string
}

const W: Record<Lang, Words> = {
  en: {
    plus: 'plus',
    minus: 'minus',
    times: 'times',
    dividedBy: 'divided by',
    rel: {
      '=': 'equals',
      '<': 'is less than',
      '>': 'is greater than',
      '≤': 'is less than or equal to',
      '≥': 'is greater than or equal to',
    },
    negative: 'negative',
    openParen: 'open paren',
    closeParen: 'close paren',
    openBracket: 'open bracket',
    closeBracket: 'close bracket',
    startFrac: 'start fraction',
    briefFrac: 'frac',
    over: 'over',
    endFrac: 'end fraction',
    briefEndFrac: 'end frac',
    squared: 'squared',
    cubed: 'cubed',
    toThePower: 'to the power',
    toThe: 'to the',
    endPower: 'end power',
    sqrtOf: 'the square root of',
    root: 'root',
    endRoot: 'end root',
    pi: 'pi',
  },
  id: {
    plus: 'tambah',
    minus: 'kurang',
    times: 'kali',
    dividedBy: 'dibagi',
    rel: {
      '=': 'sama dengan',
      '<': 'kurang dari',
      '>': 'lebih dari',
      '≤': 'kurang dari atau sama dengan',
      '≥': 'lebih dari atau sama dengan',
    },
    negative: 'negatif',
    openParen: 'kurung buka',
    closeParen: 'kurung tutup',
    openBracket: 'kurung siku buka',
    closeBracket: 'kurung siku tutup',
    startFrac: 'pecahan',
    briefFrac: 'pecahan',
    over: 'per',
    endFrac: 'akhir pecahan',
    briefEndFrac: 'akhir pecahan',
    squared: 'kuadrat',
    cubed: 'kubik',
    toThePower: 'pangkat',
    toThe: 'pangkat',
    endPower: 'akhir eksponen',
    sqrtOf: 'akar kuadrat dari',
    root: 'akar',
    endRoot: 'akhir akar',
    pi: 'pi',
  },
}

function numText(value: string, lang: Lang) {
  return lang === 'id' ? value.replace('.', ',') : value
}

function tidy(s: string) {
  return s
    .replace(/\s+/g, ' ')
    .replace(/\s+,/g, ',')
    .replace(/,(\s*,)+/g, ',')
    .replace(/^,\s*/, '')
    .replace(/,\s*$/, '')
    .trim()
}

// inFrac: this node is a direct part of a fraction. Brief shorthand ("a over b") is not used there,
// otherwise a/b/c and a/(b/c) would both sound like "a over b over c".
function speakRaw(n: MathNode, o: SpeechOptions, inFrac = false): string {
  const w = W[o.lang]
  const s = (c: MathNode) => speakRaw(c, o)
  const brief = o.verbosity === 'brief'
  switch (n.type) {
    case 'num':
      return numText(n.value!, o.lang)
    case 'var':
      return n.value === 'π' ? w.pi : n.value!
    case 'add':
      return n.children.map((c, i) => (i === 0 ? s(c) : `${n.ops![i - 1] === '+' ? w.plus : w.minus} ${s(c)}`)).join(' ')
    case 'mul':
      return n.children
        .map((c, i) => {
          if (i === 0) return s(c)
          const spoken = s(c)
          const explicit = n.ops![i - 1] === 'times'
          // Spoken implicit products must not merge into one number ("2 3" ≠ "23") or a mixed number.
          const needsTimes = explicit || /^[0-9]/.test(spoken) || (n.children[i - 1].type === 'num' && c.type === 'frac')
          return needsTimes ? `${w.times} ${spoken}` : spoken
        })
        .join(' ')
    case 'relation':
      return n.children.map((c, i) => (i === 0 ? s(c) : `${w.rel[n.ops![i - 1] as string]} ${s(c)}`)).join(' ')
    case 'div':
      return `${s(n.children[0])} ${w.dividedBy} ${s(n.children[1])}`
    case 'frac': {
      const [a, b] = n.children
      if (brief && !inFrac && isAtomic(a) && isAtomic(b)) return `${s(a)} ${w.over} ${s(b)}`
      const start = brief ? w.briefFrac : w.startFrac
      const end = brief ? w.briefEndFrac : w.endFrac
      const part = (c: MathNode) => speakRaw(c, o, true)
      return `, ${start}, ${part(a)}, ${w.over}, ${part(b)}, ${end},`
    }
    case 'pow': {
      const [base, exp] = n.children
      if (exp.type === 'num' && exp.value === '2') return `${s(base)} ${w.squared}`
      if (exp.type === 'num' && exp.value === '3') return `${s(base)} ${w.cubed}`
      if (brief && isAtomic(exp)) return `${s(base)} ${w.toThe} ${s(exp)}`
      return `${s(base)} ${w.toThePower}, ${s(exp)}, ${w.endPower},`
    }
    case 'sqrt': {
      const r = n.children[0]
      if (brief && isAtomic(r)) return `${w.root} ${s(r)}`
      return `, ${brief ? w.root : w.sqrtOf}, ${s(r)}, ${w.endRoot},`
    }
    case 'group': {
      const bracket = n.value === '['
      return `, ${bracket ? w.openBracket : w.openParen}, ${s(n.children[0])}, ${bracket ? w.closeBracket : w.closeParen},`
    }
    case 'neg':
      return `${w.negative} ${s(n.children[0])}`
  }
}

export function speak(n: MathNode, opts: SpeechOptions): string {
  return tidy(speakRaw(n, opts))
}

// ---------- Overview ("O" key): the big shape first, details later ----------

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function shape(n: MathNode, o: SpeechOptions): string {
  const en = o.lang === 'en'
  switch (n.type) {
    case 'num':
    case 'var':
      return speak(n, o)
    case 'add':
      return en ? `a sum of ${n.children.length} terms` : `penjumlahan ${n.children.length} suku`
    case 'mul':
      return en ? `a product of ${n.children.length} factors` : `perkalian ${n.children.length} faktor`
    case 'frac':
      return en ? 'a fraction' : 'pecahan'
    case 'pow':
      return en ? 'a power' : 'perpangkatan'
    case 'sqrt':
      return en ? 'a square root' : 'akar kuadrat'
    case 'group':
      return en ? 'an expression in parentheses' : 'ekspresi dalam kurung'
    case 'neg':
      return `${W[o.lang].negative} ${shape(n.children[0], o)}`
    case 'div':
      return en ? 'a division' : 'pembagian'
    case 'relation':
      return n.ops!.every((x) => x === '=') ? (en ? 'an equation' : 'persamaan') : en ? 'an inequality' : 'pertidaksamaan'
  }
}

export function overview(n: MathNode, o: SpeechOptions): string {
  const en = o.lang === 'en'
  const sh = (c: MathNode) => shape(c, o)
  switch (n.type) {
    case 'relation': {
      if (n.children.length !== 2) return cap(sh(n)) + '.'
      const [l, r] = n.children
      const isEq = n.ops![0] === '='
      const head = isEq
        ? en ? 'Equation.' : 'Persamaan.'
        : en ? `Inequality: left side ${W.en.rel[n.ops![0] as string]} right side.` : `Pertidaksamaan: ruas kiri ${W.id.rel[n.ops![0] as string]} ruas kanan.`
      return en ? `${head} Left side: ${sh(l)}. Right side: ${sh(r)}.` : `${head} Ruas kiri: ${sh(l)}. Ruas kanan: ${sh(r)}.`
    }
    case 'frac':
      return en
        ? `A fraction. Numerator: ${sh(n.children[0])}. Denominator: ${sh(n.children[1])}.`
        : `Pecahan. Pembilang: ${sh(n.children[0])}. Penyebut: ${sh(n.children[1])}.`
    case 'pow':
      return en
        ? `A power. Base: ${sh(n.children[0])}. Exponent: ${sh(n.children[1])}.`
        : `Perpangkatan. Basis: ${sh(n.children[0])}. Eksponen: ${sh(n.children[1])}.`
    case 'sqrt':
      return en ? `A square root of ${sh(n.children[0])}.` : `Akar kuadrat dari ${sh(n.children[0])}.`
    case 'add': {
      // Keep each term's sign: "x minus 1", not "x; 1".
      const w = W[o.lang]
      const terms = n.children.map((c, i) => (i === 0 ? sh(c) : `${n.ops![i - 1] === '+' ? w.plus : w.minus} ${sh(c)}`)).join(', ')
      return en ? `A sum of ${n.children.length} terms: ${terms}.` : `Penjumlahan ${n.children.length} suku: ${terms}.`
    }
    default:
      return cap(sh(n)) + '.'
  }
}

// ---------- Breadcrumb: where am I? ----------

const ROLE: Record<Lang, Record<Role, string>> = {
  en: {
    lhs: 'left side', rhs: 'right side', side: 'side', term: 'term', factor: 'factor',
    numerator: 'numerator', denominator: 'denominator', base: 'base', exponent: 'exponent',
    radicand: 'inside the root', inner: 'inside parentheses', operand: 'after negative',
    dividend: 'dividend', divisor: 'divisor',
  },
  id: {
    lhs: 'ruas kiri', rhs: 'ruas kanan', side: 'ruas', term: 'suku', factor: 'faktor',
    numerator: 'pembilang', denominator: 'penyebut', base: 'basis', exponent: 'eksponen',
    radicand: 'di dalam akar', inner: 'di dalam kurung', operand: 'setelah negatif',
    dividend: 'yang dibagi', divisor: 'pembagi',
  },
}

export function breadcrumb(root: MathNode, id: string, o: SpeechOptions): string {
  const nodes = pathNodes(root, id)
  if (nodes.length === 1) {
    const whole = root.type === 'relation' ? (o.lang === 'en' ? 'whole equation' : 'seluruh persamaan') : o.lang === 'en' ? 'whole expression' : 'seluruh ekspresi'
    return whole
  }
  const parts: string[] = []
  for (let k = 1; k < nodes.length; k++) {
    const parent = nodes[k - 1]
    const n = nodes[k]
    const label = ROLE[o.lang][n.role ?? 'operand']
    const idx = parent.children.indexOf(n) + 1
    const counted = n.role === 'term' || n.role === 'factor' || n.role === 'side'
    parts.push(counted ? (o.lang === 'en' ? `${label} ${idx} of ${parent.children.length}` : `${label} ${idx} dari ${parent.children.length}`) : label)
  }
  return parts.join(' > ')
}

export function describe(root: MathNode, id: string, o: SpeechOptions) {
  const n = getNode(root, id) ?? root
  // A term keeps the sign written in front of it: in "2x − 1", term 2 is "minus 1", not "1".
  const path = pathNodes(root, id)
  const parent = path.length > 1 ? path[path.length - 2] : undefined
  const k = parent ? parent.children.indexOf(n) : -1
  const sign = parent?.type === 'add' && k > 0 ? (parent.ops![k - 1] === '-' ? W[o.lang].minus : W[o.lang].plus) : ''
  const text = sign ? `${sign} ${speak(n, o)}` : speak(n, o)
  return { text, overview: overview(n, o), breadcrumb: breadcrumb(root, id, o) }
}
