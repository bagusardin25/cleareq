// Shared engine types (PRD v2 §7). One AST feeds MathML, speech, navigation and evaluation.

export type NodeType =
  | 'relation' // a = b, a < b, ... (n-ary with `ops`)
  | 'add' // terms joined by + / − (n-ary with `ops`)
  | 'mul' // factors joined by explicit or implicit multiplication (n-ary with `ops`)
  | 'div' // inline division a ÷ b
  | 'frac' // [numerator, denominator]
  | 'pow' // [base, exponent]
  | 'sqrt' // [radicand]
  | 'group' // explicit parentheses [inner]
  | 'neg' // unary minus [operand]
  | 'var'
  | 'num'

export type Role =
  | 'lhs'
  | 'rhs'
  | 'side'
  | 'term'
  | 'factor'
  | 'numerator'
  | 'denominator'
  | 'base'
  | 'exponent'
  | 'radicand'
  | 'inner'
  | 'operand'
  | 'dividend'
  | 'divisor'

export type RelOp = '=' | '<' | '>' | '≤' | '≥'
export type AddOp = '+' | '-'
export type MulOp = 'times' | 'implicit'

export interface MathNode {
  /** Path id: "r" for the root, then ".0", ".1"… for each child, e.g. "r.0.1". */
  id: string
  type: NodeType
  /** Text of a leaf: digits ("2.5", normalised to a dot) or a letter ("x"). */
  value?: string
  /** Operators between children for n-ary nodes; length = children.length - 1. */
  ops?: (RelOp | AddOp | MulOp)[]
  children: MathNode[]
  role?: Role
}

export interface ParseResult {
  ok: boolean
  ast?: MathNode
  mathml?: string
  /** English message. */
  error?: string
  /** Bahasa Indonesia message. */
  errorId?: string
  /** The token that is outside ClearEq's scope (e.g. "\\int"), when that is the reason. */
  outOfScopeToken?: string
  /** 0-based character position of the problem in the raw input. */
  position?: number
}

export type Lang = 'en' | 'id'
export type Verbosity = 'verbose' | 'brief'

export interface SpeechOptions {
  lang: Lang
  verbosity: Verbosity
}

export type MoveAction = 'in' | 'out' | 'next' | 'prev' | 'root'

export interface MoveResult {
  nextId: string
  moved: boolean
  boundary?: 'top' | 'bottom' | 'start' | 'end'
}

export type TaskKind = 'simplify' | 'solve-linear'

export interface Task {
  id: string
  kind: TaskKind
  promptEn: string
  promptId: string
  startRaw: string
  targetRaw?: string
  source: 'synthetic' | 'openstax-cc-by'
  attribution?: string
}

export type StepStatus = 'equivalent' | 'solved' | 'not-equivalent' | 'invalid' | 'out-of-scope'

export interface Counterexample {
  /** Variable assignment used, e.g. { x: 2 }. */
  at: Record<string, number>
  /** Value (expressions) or solution (linear equations) of the previous line. */
  prev: number
  /** Value (expressions) or solution (linear equations) of this line. */
  curr: number
  kind: 'value' | 'solution'
}

export type DiagnosticCode = 'fraction-needs-parentheses' | 'minus-before-parentheses'

export interface StepCheck {
  status: StepStatus
  counterexample?: Counterexample
  diagnostic?: DiagnosticCode
  /** For 'fraction-needs-parentheses': the input the student probably meant. */
  suggestion?: string
  message: { en: string; id: string }
}
