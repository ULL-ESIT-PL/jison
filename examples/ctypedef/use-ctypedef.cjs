const { parser } = require('./ctypedef.cjs');

function createContext() {
    return {
        types: new Set(),
        symbols: new Map(),
        declared: new Map(),
        out: [],
        isDeclared(name) {
            if (!this.declared.has(name)) throw new Error(`Variable "${name}" has not been declared`);
        },
        lookup(name) {
            this.isDeclared(name);
            if (!this.symbols.has(name)) throw new Error(`${name} not defined`);
            return this.symbols.get(name);
        }
    };
}

function parse(source) {
    const p = new parser.Parser();   // It creates a new parser instance for each parse, so that the state is not shared between parses.
    p.yy = createContext();          // It creates a new context for each parse, so that the state is not shared between parses.
    return p.parse(source);
}
const input = process.argv[2] || 'type T = number; T x; x = 2; x + 40;'; // [ 'v : T', 42 ]
// Try: 'type T=number; T x;  x = 5+T; x + 40;'    // Error. Expecting 'ID', 'NUM', got 'TYPENAME'
// Try: 'type T=number; T x;  T = 5;'              // Error. Expecting 'ID', got '='
// Try: 'type T=number; T v;  x = 5;'              // Error: Variable "x" has not been declared

try {
    console.log(parse(input));
} catch (error) {
    console.error(error.message);
    process.exit(1);
}
