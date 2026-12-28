const { parser } = require('./ctypedef.cjs');

parser.yy = {
  types: new Set(),
  symbols: new Map(),
  out: [],
  lookup(name) {
    if (!this.symbols.has(name)) throw new Error(`${name} not defined`);
    if (this.types.has(name)) throw new Error(`${name} is a type name, not a value`);
    return this.symbols.get(name);
  }
};

const input = process.argv[2] || 'type T = number; T v; x = 2; x + 40;'; // [ 'v : T', 42 ]
// Try: 'type T=number; T v;  x = 5+T; x + 40;'  // Error. Expecting 'ID', 'NUM', got 'TYPENAME'
// Try: 'type T=number; T v;  T = 5;'            // Error. Expecting 'ID', got '='
console.log(parser.parse(input));
