const { parser } = require('./ctypedef.cjs');

parser.yy = {
  types: new Set(),
  symbols: new Map(),
  declared: new Map(),
  out: [],
  lookup(name) {
    if (!this.symbols.has(name)) throw new Error(`${name} not defined`);
    if (!this.declared.has(name)) throw new Error(`Variable "${name}" has not been declared`);
    return this.symbols.get(name);
  }
};

const input = process.argv[2] || 'type T = number; T x; x = 2; x + 40;'; // [ 'v : T', 42 ]
// Try: 'type T=number; T x;  x = 5+T; x + 40;'    // Error. Expecting 'ID', 'NUM', got 'TYPENAME'
// Try: 'type T=number; T x;  T = 5;'              // Error. Expecting 'ID', got '='
// Try: 'type T=number; T v;  x = 5;'              // Error: Variable "x" has not been declared
console.log(parser.parse(input));
