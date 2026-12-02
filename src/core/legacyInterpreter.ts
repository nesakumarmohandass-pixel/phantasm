import type { CustomProgram } from '../types';

export type TokenType =
  | 'NUMBER'
  | 'IDENT'
  | 'OP'
  | 'CMP'
  | 'QUESTION'
  | 'COLON'
  | 'LPAREN'
  | 'RPAREN'
  | 'COMMA'
  | 'EOF';

export interface Token {
  type: TokenType;
  value: string;
}

export type ExprNode =
  | { kind: 'number'; value: number }
  | { kind: 'var'; name: string }
  | { kind: 'unary'; op: string; arg: ExprNode }
  | { kind: 'binary'; op: string; left: ExprNode; right: ExprNode }
  | { kind: 'cond'; test: ExprNode; consequent: ExprNode; alternate: ExprNode }
  | { kind: 'call'; fn: string; args: ExprNode[] };

const BUILTIN_FNS = new Set([
  'sqrt',
  'sqr',
  'abs',
  'sin',
  'cos',
  'tan',
  'round',
  'int',
  'floor',
  'ceil',
  'log',
  'exp',
  'min',
  'max',
  'pow',
]);

/** Tokenize a mathematical or legacy expression string (including comparisons & ternary) */
export function tokenizeExpression(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < input.length && /[0-9.]/.test(input[i])) {
        numStr += input[i++];
      }
      tokens.push({ type: 'NUMBER', value: numStr });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let idStr = '';
      while (i < input.length && /[a-zA-Z0-9_.]/.test(input[i])) {
        idStr += input[i++];
      }
      const lower = idStr.toLowerCase();
      if (lower === 'mod') {
        tokens.push({ type: 'OP', value: '%' });
      } else if (lower === 'and') {
        tokens.push({ type: 'CMP', value: '&&' });
      } else if (lower === 'or') {
        tokens.push({ type: 'CMP', value: '||' });
      } else {
        const clean = lower.startsWith('math.') ? lower.slice(5) : idStr;
        tokens.push({ type: 'IDENT', value: clean });
      }
      continue;
    }

    // Multi-char comparison operators: >=, <=, <>, !=, ==
    const two = input.slice(i, i + 2);
    if (two === '>=' || two === '<=' || two === '<>' || two === '!=' || two === '==') {
      tokens.push({ type: 'CMP', value: two === '<>' ? '!=' : two });
      i += 2;
      continue;
    }

    if (ch === '>' || ch === '<' || ch === '=') {
      tokens.push({ type: 'CMP', value: ch === '=' ? '==' : ch });
      i++;
      continue;
    }

    if (ch === '?') {
      tokens.push({ type: 'QUESTION', value: '?' });
      i++;
      continue;
    }

    if (ch === ':') {
      tokens.push({ type: 'COLON', value: ':' });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'LPAREN', value: '(' });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'RPAREN', value: ')' });
      i++;
      continue;
    }

    if (ch === ',') {
      tokens.push({ type: 'COMMA', value: ',' });
      i++;
      continue;
    }

    if ('+-*/^%'.includes(ch)) {
      tokens.push({ type: 'OP', value: ch });
      i++;
      continue;
    }

    i++;
  }

  tokens.push({ type: 'EOF', value: '' });
  return tokens;
}

/** Recursive-descent AST parser supporting arithmetic, comparisons, and ternary conditionals */
export function parseExpression(expr: string): ExprNode {
  const tokens = tokenizeExpression(expr);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseConditional(): ExprNode {
    const test = parseLogical();
    if (peek().type === 'QUESTION') {
      consume();
      const consequent = parseConditional();
      if (peek().type === 'COLON') {
        consume();
      }
      const alternate = parseConditional();
      return { kind: 'cond', test, consequent, alternate };
    }
    return test;
  }

  function parseLogical(): ExprNode {
    let left = parseComparison();
    while (peek().type === 'CMP' && (peek().value === '&&' || peek().value === '||')) {
      const op = consume().value;
      const right = parseComparison();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  function parseComparison(): ExprNode {
    let left = parseAddSub();
    while (
      peek().type === 'CMP' &&
      peek().value !== '&&' &&
      peek().value !== '||'
    ) {
      const op = consume().value;
      const right = parseAddSub();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  function parseAddSub(): ExprNode {
    let left = parseMulDiv();
    while (peek().type === 'OP' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const right = parseMulDiv();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  function parseMulDiv(): ExprNode {
    let left = parsePower();
    while (
      peek().type === 'OP' &&
      (peek().value === '*' || peek().value === '/' || peek().value === '%')
    ) {
      const op = consume().value;
      const right = parsePower();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  function parsePower(): ExprNode {
    let left = parseUnary();
    if (peek().type === 'OP' && peek().value === '^') {
      consume();
      const right = parsePower();
      left = { kind: 'binary', op: '^', left, right };
    }
    return left;
  }

  function parseUnary(): ExprNode {
    if (peek().type === 'OP' && (peek().value === '-' || peek().value === '+')) {
      const op = consume().value;
      return { kind: 'unary', op, arg: parseUnary() };
    }
    return parsePrimary();
  }

  function parsePrimary(): ExprNode {
    const tok = peek();
    if (tok.type === 'NUMBER') {
      consume();
      const val = Number.parseFloat(tok.value);
      return { kind: 'number', value: Number.isFinite(val) ? val : 0 };
    }

    if (tok.type === 'IDENT') {
      consume();
      if (peek().type === 'LPAREN') {
        consume();
        const args: ExprNode[] = [];
        if (peek().type !== 'RPAREN') {
          args.push(parseConditional());
          while (peek().type === 'COMMA') {
            consume();
            args.push(parseConditional());
          }
        }
        if (peek().type === 'RPAREN') consume();
        return { kind: 'call', fn: tok.value.toLowerCase(), args };
      }
      return { kind: 'var', name: tok.value };
    }

    if (tok.type === 'LPAREN') {
      consume();
      const inner = parseConditional();
      if (peek().type === 'RPAREN') consume();
      return inner;
    }

    consume();
    return { kind: 'number', value: 0 };
  }

  return parseConditional();
}

function roundToLegacyPrecision(
  value: number,
  mode: 'float64' | 'float32' | 'int16-trunc' | 'currency-4dp'
): number {
  if (!Number.isFinite(value)) return 0;
  switch (mode) {
    case 'float32':
      return Math.fround(value);
    case 'int16-trunc':
      return Math.trunc(value);
    case 'currency-4dp':
      return Math.round(value * 10000) / 10000;
    default:
      return value;
  }
}

/** Evaluate an AST node under either legacy precision constraints or modern Float64 */
export function evaluateAst(
  node: ExprNode,
  env: Record<string, number>,
  mode: 'float64' | 'float32' | 'int16-trunc' | 'currency-4dp' = 'float64'
): number {
  const quantize = (v: number) => roundToLegacyPrecision(v, mode);

  switch (node.kind) {
    case 'number':
      return quantize(node.value);

    case 'var': {
      const lower = node.name.toLowerCase();
      if (lower === 'pi') return quantize(Math.PI);
      if (lower === 'e') return quantize(Math.E);
      const matchKey = Object.keys(env).find((k) => k.toLowerCase() === lower);
      return quantize(matchKey ? env[matchKey] : 0);
    }

    case 'unary': {
      const v = evaluateAst(node.arg, env, mode);
      return quantize(node.op === '-' ? -v : v);
    }

    case 'cond': {
      const testVal = evaluateAst(node.test, env, mode);
      return testVal !== 0
        ? evaluateAst(node.consequent, env, mode)
        : evaluateAst(node.alternate, env, mode);
    }

    case 'binary': {
      const l = evaluateAst(node.left, env, mode);
      const r = evaluateAst(node.right, env, mode);
      switch (node.op) {
        case '+':
          return quantize(l + r);
        case '-':
          return quantize(l - r);
        case '*':
          return quantize(l * r);
        case '/':
          return r === 0 ? 0 : quantize(l / r);
        case '%':
          return r === 0 ? 0 : quantize(l % r);
        case '^':
          return quantize(Math.pow(l, r));
        case '>':
          return l > r ? 1 : 0;
        case '<':
          return l < r ? 1 : 0;
        case '>=':
          return l >= r ? 1 : 0;
        case '<=':
          return l <= r ? 1 : 0;
        case '==':
          return l === r ? 1 : 0;
        case '!=':
          return l !== r ? 1 : 0;
        case '&&':
          return l !== 0 && r !== 0 ? 1 : 0;
        case '||':
          return l !== 0 || r !== 0 ? 1 : 0;
        default:
          return 0;
      }
    }

    case 'call': {
      const args = node.args.map((a) => evaluateAst(a, env, mode));
      const a0 = args[0] ?? 0;
      const a1 = args[1] ?? 0;
      switch (node.fn) {
        case 'sqrt':
        case 'sqr':
          return quantize(Math.sqrt(Math.max(0, a0)));
        case 'abs':
          return quantize(Math.abs(a0));
        case 'sin':
          return quantize(Math.sin(a0));
        case 'cos':
          return quantize(Math.cos(a0));
        case 'tan':
          return quantize(Math.tan(a0));
        case 'round':
          return quantize(Math.round(a0));
        case 'int':
        case 'floor':
          return quantize(Math.floor(a0));
        case 'ceil':
          return quantize(Math.ceil(a0));
        case 'log':
          return quantize(Math.log(Math.max(1e-9, a0)));
        case 'exp':
          return quantize(Math.exp(Math.min(50, a0)));
        case 'min':
          return quantize(Math.min(...(args.length ? args : [0])));
        case 'max':
          return quantize(Math.max(...(args.length ? args : [0])));
        case 'pow':
          return quantize(Math.pow(a0, a1));
        default:
          return 0;
      }
    }
  }
}

export function countAstNodes(node: ExprNode): number {
  switch (node.kind) {
    case 'number':
    case 'var':
      return 1;
    case 'unary':
      return 1 + countAstNodes(node.arg);
    case 'binary':
      return 1 + countAstNodes(node.left) + countAstNodes(node.right);
    case 'cond':
      return 1 + countAstNodes(node.test) + countAstNodes(node.consequent) + countAstNodes(node.alternate);
    case 'call':
      return 1 + node.args.reduce((sum, a) => sum + countAstNodes(a), 0);
  }
}

function collectIdentifiers(node: ExprNode, out: Set<string>): void {
  if (node.kind === 'var') {
    const low = node.name.toLowerCase();
    if (low !== 'pi' && low !== 'e' && !BUILTIN_FNS.has(low)) {
      out.add(node.name);
    }
  } else if (node.kind === 'unary') {
    collectIdentifiers(node.arg, out);
  } else if (node.kind === 'binary') {
    collectIdentifiers(node.left, out);
    collectIdentifiers(node.right, out);
  } else if (node.kind === 'cond') {
    collectIdentifiers(node.test, out);
    collectIdentifiers(node.consequent, out);
    collectIdentifiers(node.alternate, out);
  } else if (node.kind === 'call') {
    node.args.forEach((a) => collectIdentifiers(a, out));
  }
}

function stripLegacyTypeCast(expr: string): string {
  return expr
    .replace(/\b(CDbl|CCur|CInt|CLng|CSng|Number)\s*\(/gi, '(')
    .replace(/(\d+(?:\.\d+)?)#/g, '$1')
    .replace(/;+$/, '')
    .trim();
}

/** Convert inline `IF cond THEN target = a ELSE target = b` into `target = (cond) ? (a) : (b)` */
function normalizeLegacyConditionalLine(line: string): string {
  const assignCond = line.match(
    /^IF\s+(.+?)\s+THEN\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*(?::=|=)\s*(.+?)\s+ELSE\s+(?:\2\s*(?::=|=)\s*)?(.+)$/i
  );
  if (assignCond) {
    const [, cond, target, thenExpr, elseExpr] = assignCond;
    return `${target} = (${cond}) ? (${thenExpr}) : (${elseExpr})`;
  }

  // Handle `target = IF cond THEN a ELSE b`
  const inlineTernary = line.replace(
    /\bIF\s+(.+?)\s+THEN\s+(.+?)\s+ELSE\s+(.+)$/i,
    '($1) ? ($2) : ($3)'
  );
  return inlineTernary;
}

/**
 * Parses raw VB6, Turbo Pascal, ActionScript 2.0, or math scripts into an interactive
 * Dual-State Program with extracted input variables, output formulas, and TypeScript codegen.
 */
export function parseLegacyProgram(rawSource: string, filename: string): CustomProgram {
  const lowerSrc = rawSource.toLowerCase();
  let dialect: CustomProgram['dialect'] = 'Legacy Expression';
  let legacyPrecisionMode: CustomProgram['legacyPrecisionMode'] = 'float32';

  if (lowerSrc.includes('dim ') || lowerSrc.includes('byval ') || lowerSrc.includes('function ')) {
    dialect = 'Visual Basic 6';
    legacyPrecisionMode = lowerSrc.includes('currency') ? 'currency-4dp' : 'float32';
  } else if (lowerSrc.includes(':=') || lowerSrc.includes('program ') || lowerSrc.includes('begin')) {
    dialect = 'Turbo Pascal';
    legacyPrecisionMode = lowerSrc.includes('integer') ? 'int16-trunc' : 'float32';
  } else if (lowerSrc.includes('var ') && (lowerSrc.includes(':number') || lowerSrc.includes('onenterframe'))) {
    dialect = 'ActionScript 2.0';
    legacyPrecisionMode = 'float32';
  }

  const lines = rawSource
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("'") && !l.startsWith('//') && !l.startsWith('(*'));

  const assignments: Array<{ name: string; expression: string }> = [];
  const defaultValues: Record<string, number> = {};
  const parseWarnings: string[] = [];

  for (const rawLine of lines) {
    const condNormalized = normalizeLegacyConditionalLine(rawLine);
    const cleanLine = condNormalized
      .replace(/^(?:var|let|const|dim)\s+/i, '')
      .replace(/:\s*(?:Number|Real|Double|Currency|Integer|Single)/gi, '')
      .replace(/;$/, '')
      .trim();

    const assignMatch = cleanLine.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*(?::=|=)\s*(.+)$/);
    if (assignMatch) {
      const lhs = assignMatch[1];
      const rhs = stripLegacyTypeCast(assignMatch[2]);
      const numericLiteral = Number(rhs);
      if (/^-?\d+(\.\d+)?$/.test(rhs) && Number.isFinite(numericLiteral)) {
        defaultValues[lhs] = numericLiteral;
      } else {
        assignments.push({ name: lhs, expression: rhs });
      }
    }
  }

  if (assignments.length === 0 && lines.length > 0) {
    const expr = stripLegacyTypeCast(normalizeLegacyConditionalLine(lines[lines.length - 1]));
    assignments.push({ name: 'result', expression: expr });
    parseWarnings.push('No explicit assignment detected; evaluating final expression as `result`.');
  }

  const definedOutputs = new Set(assignments.map((a) => a.name.toLowerCase()));
  const inputVars = new Set<string>(Object.keys(defaultValues));

  for (const item of assignments) {
    const ast = parseExpression(item.expression);
    const refs = new Set<string>();
    collectIdentifiers(ast, refs);
    refs.forEach((id) => {
      if (!definedOutputs.has(id.toLowerCase())) {
        inputVars.add(id);
      }
    });
  }

  const variables = Array.from(inputVars).map((name) => ({
    name,
    defaultValue: defaultValues[name] ?? 100,
  }));

  if (variables.length === 0) {
    variables.push({ name: 'x', defaultValue: 50 });
  }

  const paramList = variables.map((v) => `  ${v.name}: number = ${v.defaultValue}`).join(',\n');
  const bodyLines = assignments
    .map((a) => {
      const jsExpr = a.expression
        .replace(/\^/g, '**')
        .replace(/\bAND\b/gi, '&&')
        .replace(/\bOR\b/gi, '||')
        .replace(/<>/g, '!==')
        .replace(/\bSqr\s*\(/gi, 'Math.sqrt(')
        .replace(/\bSqrt\s*\(/gi, 'Math.sqrt(')
        .replace(/\bAbs\s*\(/gi, 'Math.abs(')
        .replace(/\bSin\s*\(/gi, 'Math.sin(')
        .replace(/\bCos\s*\(/gi, 'Math.cos(');
      return `  const ${a.name} = ${jsExpr};`;
    })
    .join('\n');
  const returnKeys = assignments.map((a) => a.name).join(', ');

  const generatedTypeScript = `/**
 * Reincarnated from ${dialect} (${filename})
 * Synthesized via PHANTASM AST Decompiler -> IEEE-754 Float64
 */
export function executeReincarnatedModule(
${paramList}
) {
${bodyLines}
  return { ${returnKeys} };
}`;

  return {
    filename,
    dialect,
    rawSource,
    generatedTypeScript,
    variables,
    outputs: assignments,
    parseWarnings,
    legacyPrecisionMode,
  };
}

export interface AstInspectionReport {
  dialect: CustomProgram['dialect'];
  precisionMode: CustomProgram['legacyPrecisionMode'];
  lineCount: number;
  tokenCount: number;
  astNodeCount: number;
  variables: string[];
  formulas: Array<{ name: string; expression: string; nodeCount: number }>;
  sampleTokens: Token[];
  generatedTypeScript: string;
}

/** Real AST inspection report used by SpectralScanner for live source analysis */
export function inspectProgramAst(rawSource: string, filename: string): AstInspectionReport {
  const prog = parseLegacyProgram(rawSource, filename);
  const allTokens = tokenizeExpression(rawSource);
  let totalNodes = 0;

  const formulas = prog.outputs.map((out) => {
    const ast = parseExpression(out.expression);
    const nodeCount = countAstNodes(ast);
    totalNodes += nodeCount;
    return {
      name: out.name,
      expression: out.expression,
      nodeCount,
    };
  });

  return {
    dialect: prog.dialect,
    precisionMode: prog.legacyPrecisionMode,
    lineCount: rawSource.split(/\r?\n/).length,
    tokenCount: Math.max(0, allTokens.length - 1),
    astNodeCount: totalNodes,
    variables: prog.variables.map((v) => `${v.name}=${v.defaultValue}`),
    formulas,
    sampleTokens: allTokens.slice(0, 14),
    generatedTypeScript: prog.generatedTypeScript,
  };
}

/**
 * Evaluates a CustomProgram in BOTH independent runtimes (Legacy precision vs. Modern Float64)
 * and measures real execution time & mathematical drift.
 */
export function runCustomProgramComparison(
  program: CustomProgram,
  inputEnv: Record<string, number>,
  induceChaos: boolean = false
) {
  const legacyEnv = { ...inputEnv };
  const modernEnv = { ...inputEnv };

  const t0 = performance.now();
  const legacyOutputs: Record<string, number> = {};
  for (const out of program.outputs) {
    const ast = parseExpression(out.expression);
    const val = evaluateAst(ast, legacyEnv, program.legacyPrecisionMode);
    legacyOutputs[out.name] = val;
    legacyEnv[out.name] = val;
  }
  const legacyTimeMs = Math.max(0.05, performance.now() - t0);

  const t1 = performance.now();
  const modernOutputs: Record<string, number> = {};
  for (const out of program.outputs) {
    const ast = parseExpression(out.expression);
    let val = evaluateAst(ast, modernEnv, 'float64');
    if (induceChaos) {
      val = val * 1.042;
    }
    modernOutputs[out.name] = val;
    modernEnv[out.name] = val;
  }
  const modernTimeMs = Math.max(0.01, performance.now() - t1);

  const diffs = program.outputs.map((o) => {
    const l = legacyOutputs[o.name] ?? 0;
    const m = modernOutputs[o.name] ?? 0;
    const absDrift = Math.abs(l - m);
    const pctDrift = l !== 0 ? (absDrift / Math.abs(l)) * 100 : absDrift * 100;
    return { name: o.name, legacy: l, modern: m, absDrift, pctDrift };
  });

  const maxDriftPct = diffs.reduce((acc, d) => Math.max(acc, d.pctDrift), 0);

  return {
    legacyOutputs,
    modernOutputs,
    diffs,
    maxDriftPct,
    legacyTimeMs,
    modernTimeMs,
  };
}
