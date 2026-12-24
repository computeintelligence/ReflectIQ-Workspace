// A small spreadsheet formula engine: references, ranges, arithmetic and the
// functions people actually use. It is parsed and evaluated in plain JavaScript
// — never eval or new Function — so a saved sheet can't run code.

export class FormulaError extends Error {}

const REF = /^\$?([A-Za-z]{1,3})\$?(\d{1,7})$/;

// Every function the engine knows, with the signature the formula bar shows
// while you type.
export const FUNCTIONS = [
  { name: "SUM", usage: "SUM(range)", hint: "Adds every number in a range." },
  { name: "AVERAGE", usage: "AVERAGE(range)", hint: "The mean of the numbers." },
  { name: "MIN", usage: "MIN(range)", hint: "The smallest number." },
  { name: "MAX", usage: "MAX(range)", hint: "The largest number." },
  { name: "COUNT", usage: "COUNT(range)", hint: "How many numbers a range holds." },
  { name: "COUNTA", usage: "COUNTA(range)", hint: "How many cells are not empty." },
  { name: "PRODUCT", usage: "PRODUCT(range)", hint: "Multiplies the numbers together." },
  { name: "ABS", usage: "ABS(number)", hint: "The value without its sign." },
  { name: "SQRT", usage: "SQRT(number)", hint: "The square root." },
  { name: "ROUND", usage: "ROUND(number, digits)", hint: "Rounds to a number of digits." },
  { name: "IF", usage: "IF(test, then, else)", hint: "Chooses between two answers." },
  { name: "AND", usage: "AND(a, b, …)", hint: "True when every test is true." },
  { name: "OR", usage: "OR(a, b, …)", hint: "True when any test is true." },
  { name: "NOT", usage: "NOT(test)", hint: "Flips true and false." },
  { name: "CONCAT", usage: "CONCAT(a, b, …)", hint: "Joins text together." },
  { name: "LEN", usage: "LEN(text)", hint: "How many characters the text has." },
  { name: "UPPER", usage: "UPPER(text)", hint: "Text in capitals." },
  { name: "LOWER", usage: "LOWER(text)", hint: "Text in lowercase." },
  { name: "TODAY", usage: "TODAY()", hint: "Today's date." },
  { name: "NOW", usage: "NOW()", hint: "Today's date and time." },
  { name: "VLOOKUP", usage: "VLOOKUP(value, table, column, [approx])", hint: "Finds a value in the first column and returns another column of that row." },
  { name: "XLOOKUP", usage: "XLOOKUP(value, lookup, return, [ifNotFound])", hint: "Looks a value up in one range and returns the matching cell of another." },
  { name: "INDEX", usage: "INDEX(range, row, [column])", hint: "The cell at a row and column inside a range." },
  { name: "MATCH", usage: "MATCH(value, range, [type])", hint: "The position of a value inside a range." },
  { name: "COUNTIF", usage: "COUNTIF(range, criteria)", hint: "Counts the cells that match a test, e.g. \">10\"." },
  { name: "SUMIF", usage: "SUMIF(range, criteria, [sumRange])", hint: "Adds the cells whose test passes." },
  { name: "SUMIFS", usage: "SUMIFS(sumRange, range, criteria, …)", hint: "Adds cells that pass every test." },
  { name: "PMT", usage: "PMT(rate, periods, amount, [future], [type])", hint: "The payment for a loan at a fixed rate." },
];

export function colIndex(letters) {
  const upper = String(letters || "").toUpperCase();
  let index = 0;
  for (let i = 0; i < upper.length; i += 1) index = index * 26 + (upper.charCodeAt(i) - 64);
  return index - 1;
}

export function colName(index) {
  let n = Math.max(0, Math.floor(Number(index) || 0)) + 1;
  let name = "";
  while (n > 0) {
    const remainder = (n - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
}

// "Sheet2!A1" and "A1" both resolve here; the sheet part is optional.
function parseRefToken(value) {
  const text = String(value || "");
  const bang = text.lastIndexOf("!");
  const sheet = bang >= 0 ? text.slice(0, bang) : null;
  const match = (bang >= 0 ? text.slice(bang + 1) : text).match(REF);
  if (!match) return null;
  return { sheet, col: colIndex(match[1]), row: Number(match[2]) - 1 };
}

function tokenize(input) {
  const tokens = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") {
      i += 1;
      continue;
    }
    if (ch === '"') {
      let j = i + 1;
      let text = "";
      while (j < input.length && input[j] !== '"') {
        text += input[j];
        j += 1;
      }
      if (j >= input.length) throw new FormulaError("#ERROR!");
      tokens.push({ type: "string", value: text });
      i = j + 1;
      continue;
    }
    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(input[i + 1] || ""))) {
      let j = i;
      let dot = false;
      while (j < input.length && (/[0-9]/.test(input[j]) || (input[j] === "." && !dot))) {
        if (input[j] === ".") dot = true;
        j += 1;
      }
      tokens.push({ type: "number", value: Number(input.slice(i, j)) });
      i = j;
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      let j = i;
      while (j < input.length && /[A-Za-z0-9_$.!]/.test(input[j])) j += 1;
      tokens.push({ type: "word", value: input.slice(i, j) });
      i = j;
      continue;
    }
    const pair = input.slice(i, i + 2);
    if (pair === "<=" || pair === ">=" || pair === "<>") {
      tokens.push({ type: "op", value: pair });
      i += 2;
      continue;
    }
    if ("+-*/^(),:%<>=".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i += 1;
      continue;
    }
    throw new FormulaError("#ERROR!");
  }
  return tokens;
}

const num = (value) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (Array.isArray(value)) return value.length ? num(value[0]) : 0;
  if (value === "" || value == null) return 0;
  const parsed = Number(String(value).replace(/[^0-9.eE+-]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
};

const textOf = (value) => {
  if (Array.isArray(value)) return value.map(textOf).join("");
  if (value == null) return "";
  return String(value);
};

const truthy = (value) => {
  if (Array.isArray(value)) return value.length ? truthy(value[0]) : false;
  if (typeof value === "number") return value !== 0;
  return Boolean(value) && value !== "0" && value !== "FALSE" && value !== "false";
};

const flatten = (args) => args.reduce((all, arg) => all.concat(Array.isArray(arg) ? arg : [arg]), []);

const numbersOf = (args) => flatten(args).filter((value) => typeof value === "number" && Number.isFinite(value));

const first = (value) => (Array.isArray(value) ? value[0] : value);

const sameValue = (a, b) => textOf(a).trim().toLowerCase() === textOf(b).trim().toLowerCase();

// -1, 0 or 1, comparing numbers as numbers and everything else as text.
function rank(a, b) {
  const bothNumbers = typeof a === "number" && typeof b === "number";
  const x = bothNumbers ? a : textOf(a).toLowerCase();
  const y = bothNumbers ? b : textOf(b).toLowerCase();
  if (x === y) return 0;
  return x < y ? -1 : 1;
}

// A range argument, turned into rows so VLOOKUP and INDEX can look across.
function toMatrix(arg, context) {
  const meta = arg && arg.meta;
  if (meta && context?.matrix) return context.matrix(meta.from, meta.to, meta.sheet);
  return flatten([arg]).map((value) => [value]);
}

// A criteria such as ">10", "<>done" or "Books" becomes a test.
function matcher(criteria) {
  const raw = first(criteria);
  const text = typeof raw === "string" ? raw.trim() : raw;
  if (typeof text !== "string") return (value) => value === text;
  const match = text.match(/^(<=|>=|<>|<|>|=)?\s*(.*)$/);
  const op = match[1] || "=";
  const rest = match[2];
  const target = rest !== "" && Number.isFinite(Number(rest)) ? Number(rest) : rest;
  return (value) => {
    const result = rank(typeof target === "number" && typeof value === "number" ? value : textOf(value), target);
    switch (op) {
      case "=":
        return sameValue(value, target);
      case "<>":
        return !sameValue(value, target);
      case "<":
        return result < 0;
      case ">":
        return result > 0;
      case "<=":
        return result <= 0;
      case ">=":
        return result >= 0;
      default:
        return false;
    }
  };
}

function compare(op, left, right) {
  const a = Array.isArray(left) ? left[0] : left;
  const b = Array.isArray(right) ? right[0] : right;
  const bothNumbers = typeof a === "number" && typeof b === "number";
  const x = bothNumbers ? a : textOf(a);
  const y = bothNumbers ? b : textOf(b);
  switch (op) {
    case "=":
      return x === y ? 1 : 0;
    case "<>":
      return x !== y ? 1 : 0;
    case "<":
      return x < y ? 1 : 0;
    case ">":
      return x > y ? 1 : 0;
    case "<=":
      return x <= y ? 1 : 0;
    case ">=":
      return x >= y ? 1 : 0;
    default:
      throw new FormulaError("#ERROR!");
  }
}

function callFunction(name, args, context) {
  const label = String(name).toUpperCase();
  const numbers = numbersOf(args);
  switch (label) {
    case "SUM":
      return numbers.reduce((a, b) => a + b, 0);
    case "AVERAGE":
    case "AVG":
      if (!numbers.length) throw new FormulaError("#DIV/0!");
      return numbers.reduce((a, b) => a + b, 0) / numbers.length;
    case "MIN":
      return numbers.length ? Math.min(...numbers) : 0;
    case "MAX":
      return numbers.length ? Math.max(...numbers) : 0;
    case "COUNT":
      return numbers.length;
    case "COUNTA":
      return flatten(args).filter((value) => value !== "" && value != null).length;
    case "PRODUCT":
      return numbers.length ? numbers.reduce((a, b) => a * b, 1) : 0;
    case "ABS":
      return Math.abs(num(args[0]));
    case "SQRT": {
      const value = num(args[0]);
      if (value < 0) throw new FormulaError("#NUM!");
      return Math.sqrt(value);
    }
    case "ROUND": {
      const digits = num(args[1]) || 0;
      const factor = 10 ** digits;
      return Math.round(num(args[0]) * factor) / factor;
    }
    case "IF":
      return truthy(args[0]) ? (args.length > 1 ? args[1] : 1) : args.length > 2 ? args[2] : 0;
    case "AND":
      return flatten(args).every(truthy) ? 1 : 0;
    case "OR":
      return flatten(args).some(truthy) ? 1 : 0;
    case "NOT":
      return truthy(args[0]) ? 0 : 1;
    case "CONCAT":
    case "CONCATENATE":
      return flatten(args).map(textOf).join("");
    case "LEN":
      return textOf(args[0]).length;
    case "UPPER":
      return textOf(args[0]).toUpperCase();
    case "LOWER":
      return textOf(args[0]).toLowerCase();
    case "TODAY":
      return new Date().toLocaleDateString("en-US");
    case "NOW":
      return new Date().toLocaleString("en-US");
    case "VLOOKUP": {
      const key = first(args[0]);
      const rows = toMatrix(args[1], context);
      const column = Math.max(1, Math.floor(num(args[2]) || 1)) - 1;
      const exact = args[3] === undefined ? true : !truthy(args[3]);
      let found = null;
      if (exact) {
        found = rows.find((row) => sameValue(row[0], key)) || null;
      } else {
        rows.forEach((row) => {
          if (rank(row[0], key) <= 0) found = row;
        });
      }
      if (!found) return "#N/A";
      return found[column] ?? "";
    }
    case "XLOOKUP": {
      const key = first(args[0]);
      const lookup = flatten([args[1]]);
      const returns = flatten([args[2]]);
      const at = lookup.findIndex((value) => sameValue(value, key));
      if (at < 0) return args[3] === undefined ? "#N/A" : first(args[3]);
      return returns[at] ?? "";
    }
    case "INDEX": {
      const rows = toMatrix(args[0], context);
      const row = rows[Math.max(1, Math.floor(num(args[1]) || 1)) - 1];
      if (!row) throw new FormulaError("#REF!");
      if (args[2] === undefined) return row[0] ?? "";
      const value = row[Math.max(1, Math.floor(num(args[2]) || 1)) - 1];
      if (value === undefined) throw new FormulaError("#REF!");
      return value;
    }
    case "MATCH": {
      const key = first(args[0]);
      const list = flatten([args[1]]);
      const mode = args[2] === undefined ? 1 : num(args[2]);
      if (mode === 0) {
        const at = list.findIndex((value) => sameValue(value, key));
        return at < 0 ? "#N/A" : at + 1;
      }
      let best = -1;
      list.forEach((value, index) => {
        const order = rank(value, key);
        if (mode > 0 ? order <= 0 : order >= 0) best = index;
      });
      return best < 0 ? "#N/A" : best + 1;
    }
    case "COUNTIF": {
      const test = matcher(args[1]);
      return flatten([args[0]]).filter(test).length;
    }
    case "SUMIF": {
      const list = flatten([args[0]]);
      const test = matcher(args[1]);
      const sums = args[2] === undefined ? list : flatten([args[2]]);
      return list.reduce((total, value, index) => (test(value) ? total + num(sums[index]) : total), 0);
    }
    case "SUMIFS": {
      const sums = flatten([args[0]]);
      const pairs = [];
      for (let index = 1; index + 1 < args.length; index += 2) {
        pairs.push([flatten([args[index]]), matcher(args[index + 1])]);
      }
      return sums.reduce(
        (total, value, index) => (pairs.every(([list, test]) => test(list[index])) ? total + num(value) : total),
        0
      );
    }
    case "PMT": {
      const rate = num(args[0]);
      const periods = num(args[1]);
      const present = num(args[2]);
      const future = args[3] === undefined ? 0 : num(args[3]);
      const type = args[4] === undefined ? 0 : num(args[4]);
      if (periods === 0) throw new FormulaError("#DIV/0!");
      if (rate === 0) return -(present + future) / periods;
      const growth = (1 + rate) ** periods;
      return -(rate * (present * growth + future)) / ((growth - 1) * (1 + (type ? rate : 0)));
    }
    default:
      throw new FormulaError("#NAME?");
  }
}

// context.cell({ row, col, sheet }) answers with a cell's value;
// context.range(from, to, sheet) answers with every value in a rectangle;
// context.matrix(from, to, sheet) answers with rows of values;
// context.name(word) answers a defined name.
export function evaluateFormula(source, context) {
  const tokens = tokenize(String(source == null ? "" : source));
  if (!tokens.length) return "";
  let pos = 0;

  const peek = () => tokens[pos];
  const eat = (value) => {
    const token = tokens[pos];
    if (!token || token.value !== value) throw new FormulaError("#ERROR!");
    pos += 1;
  };

  const rangeOf = (from, to, sheet) => {
    const list = context.range(from, to, sheet);
    list.meta = { from, to, sheet };
    return list;
  };

  function expression() {
    return comparison();
  }

  function comparison() {
    let left = additive();
    while (peek() && peek().type === "op" && ["=", "<>", "<", ">", "<=", ">="].includes(peek().value)) {
      const op = tokens[pos].value;
      pos += 1;
      left = compare(op, left, additive());
    }
    return left;
  }

  function additive() {
    let left = multiplicative();
    while (peek() && peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
      const op = tokens[pos].value;
      pos += 1;
      const right = multiplicative();
      left = op === "+" ? num(left) + num(right) : num(left) - num(right);
    }
    return left;
  }

  function multiplicative() {
    let left = power();
    while (peek() && peek().type === "op" && (peek().value === "*" || peek().value === "/")) {
      const op = tokens[pos].value;
      pos += 1;
      const right = power();
      if (op === "*") {
        left = num(left) * num(right);
      } else {
        const divisor = num(right);
        if (divisor === 0) throw new FormulaError("#DIV/0!");
        left = num(left) / divisor;
      }
    }
    return left;
  }

  function power() {
    let left = unary();
    while (peek() && peek().type === "op" && peek().value === "^") {
      pos += 1;
      left = num(left) ** num(unary());
    }
    return left;
  }

  function unary() {
    if (peek() && peek().type === "op" && peek().value === "-") {
      pos += 1;
      return -num(unary());
    }
    if (peek() && peek().type === "op" && peek().value === "+") {
      pos += 1;
      return num(unary());
    }
    return primary();
  }

  function primary() {
    const token = tokens[pos];
    if (!token) throw new FormulaError("#ERROR!");
    if (token.type === "number" || token.type === "string") {
      pos += 1;
      return token.value;
    }
    if (token.type === "op" && token.value === "(") {
      pos += 1;
      const value = expression();
      eat(")");
      return value;
    }
    if (token.type === "word") {
      pos += 1;
      if (peek() && peek().value === "(") {
        pos += 1;
        const args = [];
        if (peek() && peek().value !== ")") {
          args.push(expression());
          while (peek() && peek().value === ",") {
            pos += 1;
            args.push(expression());
          }
        }
        eat(")");
        return callFunction(token.value, args, context);
      }
      const start = parseRefToken(token.value);
      if (start) {
        if (peek() && peek().value === ":") {
          pos += 1;
          const endToken = tokens[pos];
          if (!endToken || endToken.type !== "word") throw new FormulaError("#ERROR!");
          pos += 1;
          const end = parseRefToken(endToken.value);
          if (!end) throw new FormulaError("#ERROR!");
          const sheet = start.sheet || end.sheet || null;
          return rangeOf(
            { col: start.col, row: start.row },
            { col: end.col, row: end.row },
            sheet
          );
        }
        return context.cell({ row: start.row, col: start.col, sheet: start.sheet });
      }
      const named = context.name ? context.name(token.value) : null;
      if (named) {
        if (named.kind === "range") return rangeOf(named.from, named.to, named.sheet);
        return context.cell({ row: named.row, col: named.col, sheet: named.sheet });
      }
      throw new FormulaError("#NAME?");
    }
    throw new FormulaError("#ERROR!");
  }

  const value = expression();
  if (pos < tokens.length) throw new FormulaError("#ERROR!");
  return Array.isArray(value) ? (value[0] ?? "") : value;
}