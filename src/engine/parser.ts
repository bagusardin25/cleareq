// Rule-based parser: AsciiMath-style linear input + a LaTeX subset → one AST.
// It never throws to the caller: every problem comes back as a ParseResult with a bilingual message.
import type { MathNode, MulOp, NodeType, ParseResult, RelOp, AddOp, Role } from './types'
import { toMathML } from './mathml'

type TokKind = 'num' | 'letter' | 'op' | 'lparen' | 'rparen' | 'sqrt' | 'frac' | 'pi' | 'end'
interface Tok {
  kind: TokKind
  value: string
  pos: number
}

class ParseError extends Error {
  constructor(
    public en: string,
    public id: string,
    public pos: number,
    public outOfScope?: string,
  ) {
    super(en)
  }
}

const MAX_LENGTH = 300
const MAX_DEPTH = 40

// Words that are functions, not products of letters. They are outside ClearEq's algebra scope.
const FUNCTION_WORDS = [
  'arcsin', 'arccos', 'arctan', 'sin', 'cos', 'tan', 'sec', 'csc', 'cot',
  'log', 'ln', 'exp', 'lim', 'sum', 'int', 'max', 'min', 'abs', 'det', 'mod',
]

const LATEX_OPS: Record<string, string> = {
  cdot: '*', times: '*', div: '÷', le: '≤', leq: '≤', leqslant: '≤', ge: '≥', geq: '≥', geqslant: '≥', lt: '<', gt: '>',
}
const LATEX_SKIP = new Set(['left', 'right', 'displaystyle', 'mathrm', 'mathit'])

function outOfScope(token: string, pos: number): ParseError {
  return new ParseError(
    `“${token}” is outside ClearEq's scope. It covers algebra: + − × ÷, fractions, powers, square roots, parentheses and = < > ≤ ≥.`,
    `“${token}” di luar cakupan ClearEq. Cakupannya aljabar: + − × ÷, pecahan, pangkat, akar kuadrat, kurung, dan = < > ≤ ≥.`,
    pos,
    token,
  )
}

export function tokenize(src: string): Tok[] {
  const toks: Tok[] = []
  let i = 0
  const push = (kind: TokKind, value: string, pos: number) => toks.push({ kind, value, pos })
  while (i < src.length) {
    const ch = src[i]
    if (/\s/.test(ch)) {
      i++
      continue
    }
    if (/[0-9]/.test(ch)) {
      const m = /^[0-9]+(?:[.,][0-9]+)?/.exec(src.slice(i))!
      push('num', m[0].replace(',', '.'), i)
      i += m[0].length
      continue
    }
    if (/[a-zA-Z]/.test(ch)) {
      const word = /^[a-zA-Z]+/.exec(src.slice(i))![0]
      let j = 0
      while (j < word.length) {
        const rest = word.slice(j).toLowerCase()
        const fn = FUNCTION_WORDS.find((f) => rest.startsWith(f))
        if (fn) throw outOfScope(fn, i + j)
        if (rest.startsWith('sqrt')) {
          push('sqrt', 'sqrt', i + j)
          j += 4
        } else if (rest.startsWith('pi')) {
          push('pi', 'π', i + j)
          j += 2
        } else {
          push('letter', word[j], i + j)
          j += 1
        }
      }
      i += word.length
      continue
    }
    if (ch === '\\') {
      const m = /^\\([a-zA-Z]+|.)/.exec(src.slice(i))
      if (!m) throw new ParseError('A backslash must be followed by a command.', 'Garis miring terbalik harus diikuti perintah.', i)
      const cmd = m[1]
      const start = i
      i += m[0].length
      if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') push('frac', 'frac', start)
      else if (cmd === 'sqrt') {
        const after = src.slice(i).trimStart()
        if (after.startsWith('[')) throw outOfScope('\\sqrt[n]', start)
        push('sqrt', 'sqrt', start)
      } else if (cmd === 'pi') push('pi', 'π', start)
      else if (cmd in LATEX_OPS) push('op', LATEX_OPS[cmd], start)
      else if (LATEX_SKIP.has(cmd) || [',', ';', ':', '!', ' '].includes(cmd)) continue
      else throw outOfScope('\\' + cmd, start)
      continue
    }
    const two = src.slice(i, i + 2)
    if (two === '<=' || two === '>=') {
      push('op', two === '<=' ? '≤' : '≥', i)
      i += 2
      continue
    }
    switch (ch) {
      case '+':
        push('op', '+', i)
        break
      case '-':
      case '−':
      case '–':
        push('op', '-', i)
        break
      case '*':
      case '×':
      case '·':
      case '⋅':
        push('op', '*', i)
        break
      case '/':
        push('op', '/', i)
        break
      case '÷':
      case ':':
        push('op', '÷', i)
        break
      case '^':
        push('op', '^', i)
        break
      case '²':
      case '³':
        push('op', '^', i)
        push('num', ch === '²' ? '2' : '3', i)
        break
      case '=':
      case '<':
      case '>':
      case '≤':
      case '≥':
        push('op', ch, i)
        break
      case '(':
      case '[':
      case '{':
        push('lparen', ch, i)
        break
      case ')':
      case ']':
      case '}':
        push('rparen', ch, i)
        break
      case '√':
        push('sqrt', 'sqrt', i)
        break
      case 'π':
        push('pi', 'π', i)
        break
      case '≠':
      case '!':
      case '|':
      case '%':
        throw outOfScope(ch, i)
      default:
        throw new ParseError(`Unexpected character “${ch}”.`, `Karakter tidak dikenal “${ch}”.`, i)
    }
    i++
  }
  toks.push({ kind: 'end', value: '', pos: src.length })
  return toks
}

const CLOSER: Record<string, string> = { '(': ')', '[': ']', '{': '}' }
const REL_OPS = new Set(['=', '<', '>', '≤', '≥'])

function mk(type: NodeType, children: MathNode[] = [], extra: Partial<MathNode> = {}): MathNode {
  return { id: '', type, children, ...extra }
}

/** Parentheses around a fraction part or an exponent are only grouping: drop them in the 2-D tree. */
function strip(n: MathNode): MathNode {
  return n.type === 'group' ? n.children[0] : n
}

function mulAppend(left: MathNode, right: MathNode, op: MulOp): MathNode {
  if (left.type === 'mul') return { ...left, children: [...left.children, right], ops: [...(left.ops ?? []), op] }
  return mk('mul', [left, right], { ops: [op] })
}

class Parser {
  private i = 0
  constructor(private toks: Tok[]) {}

  private peek(): Tok {
    return this.toks[this.i]
  }
  private next(): Tok {
    return this.toks[this.i++]
  }
  private isOp(t: Tok, ...vals: string[]) {
    return t.kind === 'op' && vals.includes(t.value)
  }

  parseTop(): MathNode {
    const node = this.parseRelation()
    const t = this.peek()
    if (t.kind !== 'end') {
      if (t.kind === 'rparen')
        throw new ParseError(`There is an extra “${t.value}”.`, `Ada “${t.value}” yang berlebih.`, t.pos)
      throw new ParseError(`Unexpected “${t.value}”.`, `“${t.value}” tidak terduga di sini.`, t.pos)
    }
    return node
  }

  private parseRelation(): MathNode {
    const parts = [this.parseExpr()]
    const ops: RelOp[] = []
    while (this.peek().kind === 'op' && REL_OPS.has(this.peek().value)) {
      ops.push(this.next().value as RelOp)
      parts.push(this.parseExpr())
    }
    return parts.length === 1 ? parts[0] : mk('relation', parts, { ops })
  }

  private parseExpr(): MathNode {
    const terms = [this.parseTerm()]
    const ops: AddOp[] = []
    while (this.isOp(this.peek(), '+', '-')) {
      ops.push(this.next().value as AddOp)
      terms.push(this.parseTerm())
    }
    return terms.length === 1 ? terms[0] : mk('add', terms, { ops })
  }

  private startsFactor(t: Tok): boolean {
    return t.kind === 'num' || t.kind === 'letter' || t.kind === 'pi' || t.kind === 'lparen' || t.kind === 'sqrt' || t.kind === 'frac'
  }

  private parseTerm(): MathNode {
    let left = this.parseUnary()
    for (;;) {
      const t = this.peek()
      if (this.isOp(t, '*')) {
        this.next()
        left = mulAppend(left, this.parseUnary(), 'times')
      } else if (this.isOp(t, '/')) {
        this.next()
        const right = this.parseUnary()
        left = mk('frac', [strip(left), strip(right)])
      } else if (this.isOp(t, '÷')) {
        this.next()
        left = mk('div', [left, this.parseUnary()])
      } else if (this.startsFactor(t)) {
        left = mulAppend(left, this.parsePower(), 'implicit')
      } else break
    }
    return left
  }

  private parseUnary(): MathNode {
    const t = this.peek()
    if (this.isOp(t, '-')) {
      this.next()
      return mk('neg', [this.parseUnary()])
    }
    if (this.isOp(t, '+')) {
      this.next()
      return this.parseUnary()
    }
    return this.parsePower()
  }

  private parsePower(): MathNode {
    const base = this.parsePrimary()
    if (this.isOp(this.peek(), '^')) {
      const caret = this.next()
      if (this.peek().kind === 'end')
        throw new ParseError('The exponent is missing after “^”.', 'Eksponen setelah “^” belum ditulis.', caret.pos)
      const exponent = this.parseUnary()
      return mk('pow', [base, strip(exponent)])
    }
    return base
  }

  private expectClose(open: Tok) {
    const t = this.next()
    const want = CLOSER[open.value]
    if (t.kind === 'rparen' && t.value === want) return
    if (t.kind === 'end')
      throw new ParseError(
        `A “${open.value}” is never closed. Add “${want}”.`,
        `“${open.value}” belum ditutup. Tambahkan “${want}”.`,
        open.pos,
      )
    throw new ParseError(`Expected “${want}” but found “${t.value}”.`, `Seharusnya “${want}”, tetapi ada “${t.value}”.`, t.pos)
  }

  private parseBraced(what: { en: string; id: string }): MathNode {
    const open = this.next()
    if (open.kind !== 'lparen' || open.value !== '{')
      throw new ParseError(`Write the ${what.en} inside { }.`, `Tulis ${what.id} di dalam { }.`, open.pos)
    const inner = this.parseExpr()
    this.expectClose(open)
    return inner
  }

  private parsePrimary(): MathNode {
    const t = this.next()
    switch (t.kind) {
      case 'num':
        return mk('num', [], { value: t.value })
      case 'letter':
        return mk('var', [], { value: t.value })
      case 'pi':
        return mk('var', [], { value: 'π' })
      case 'lparen': {
        const inner = this.parseExpr()
        this.expectClose(t)
        if (t.value === '{') return inner
        return mk('group', [inner], { value: t.value })
      }
      case 'sqrt': {
        const nt = this.peek()
        if (nt.kind === 'end')
          throw new ParseError('Write what goes inside the square root.', 'Tulis isi akar kuadratnya.', t.pos)
        const arg = this.parsePrimary()
        return mk('sqrt', [strip(arg)])
      }
      case 'frac': {
        const num = this.parseBraced({ en: 'numerator', id: 'pembilang' })
        const den = this.parseBraced({ en: 'denominator', id: 'penyebut' })
        return mk('frac', [num, den])
      }
      case 'end':
        throw new ParseError('The line ends too early. Something is missing at the end.', 'Baris berakhir terlalu cepat. Ada yang kurang di akhir.', t.pos)
      case 'rparen':
        throw new ParseError(`There is an extra “${t.value}”.`, `Ada “${t.value}” yang berlebih.`, t.pos)
      case 'op':
        throw new ParseError(`“${t.value}” needs something before it.`, `“${t.value}” perlu sesuatu sebelumnya.`, t.pos)
    }
  }
}

function roleFor(parent: MathNode, index: number): Role {
  switch (parent.type) {
    case 'relation':
      return parent.children.length === 2 ? (index === 0 ? 'lhs' : 'rhs') : 'side'
    case 'add':
      return 'term'
    case 'mul':
      return 'factor'
    case 'frac':
      return index === 0 ? 'numerator' : 'denominator'
    case 'pow':
      return index === 0 ? 'base' : 'exponent'
    case 'sqrt':
      return 'radicand'
    case 'group':
      return 'inner'
    case 'neg':
      return 'operand'
    case 'div':
      return index === 0 ? 'dividend' : 'divisor'
    default:
      return 'operand'
  }
}

/** Gives every node a path id ("r", "r.0", "r.0.1"…) and the role it plays in its parent. */
export function assignIds(node: MathNode, id = 'r', depth = 0): MathNode {
  if (depth > MAX_DEPTH) throw new ParseError('This expression is nested too deeply.', 'Ekspresi ini bersarang terlalu dalam.', 0)
  const out: MathNode = { ...node, id }
  out.children = node.children.map((c, i) => ({ ...assignIds(c, `${id}.${i}`, depth + 1), role: roleFor(node, i) }))
  return out
}

export function parse(raw: string): ParseResult {
  const src = raw ?? ''
  if (src.trim() === '') return { ok: false, error: 'The line is empty.', errorId: 'Barisnya masih kosong.', position: 0 }
  if (src.length > MAX_LENGTH)
    return {
      ok: false,
      error: `The line is too long (over ${MAX_LENGTH} characters).`,
      errorId: `Barisnya terlalu panjang (lebih dari ${MAX_LENGTH} karakter).`,
      position: MAX_LENGTH,
    }
  try {
    const ast = assignIds(new Parser(tokenize(src)).parseTop())
    return { ok: true, ast, mathml: toMathML(ast) }
  } catch (e) {
    if (e instanceof ParseError)
      return { ok: false, error: e.en, errorId: e.id, position: e.pos, outOfScopeToken: e.outOfScope }
    return { ok: false, error: 'Unexpected problem reading this line.', errorId: 'Ada masalah tak terduga saat membaca baris ini.', position: 0 }
  }
}
