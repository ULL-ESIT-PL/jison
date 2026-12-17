const assert = require("node:assert/strict");
const execFileSync = require("node:child_process").execFileSync;
const Jison = require("@ull-esit-pl/jison");
const Lexer = require("@ull-esit-pl/jison-lex");

const grammar = {
    lex: { rules: [["x", "return 'x';"]] },
    bnf: { S: [["x", "return yy.prefix + suffix;"]] },
    parseParams: ["suffix"]
};
const parser = new Jison.Parser(grammar);
parser.yy.prefix = "a";
assert.equal(parser.parse("x", "b"), "ab");
assert.equal(typeof parser.generate(), "string");
assert.equal(typeof new parser.Parser().generate, "undefined");
assert.equal(Jison, require("@ull-esit-pl/jison/lib/jison"));
assert.equal(Jison.Jison, Jison);
assert.equal(
    execFileSync(process.execPath, [require.resolve("@ull-esit-pl/jison/lib/cli.js"), "--version"], { encoding: "utf8" }).trim(),
    Jison.version
);

const external = Jison.Parser({ bnf: { S: [["x", "return 42;"]] } });
external.lexer = {
    options: { mode: "custom" },
    yylloc: { range: [0, 1] },
    setInput() { this.tokens = ["x"]; },
    lex() { return this.tokens.shift(); }
};
assert.equal(external.parse("x"), 42);
external.lexer.options.ranges = true;
assert.equal(external.parse("x"), 42);
external.lexer = new Lexer({ rules: [["x", "return 'x';"]] });
assert.equal(external.parse("x"), 42);

const partialYY = Jison.Parser({ bnf: { S: [["x", "return 42;"]] } });
partialYY.lexer = {
    setInput(_input, yy) {
        assert.equal(yy.prefix, undefined);
        this.tokens = ["x"];
    },
    lex() { return this.tokens.shift(); }
};
assert.equal(partialYY.parse("x"), 42);

const errors = Jison.Parser({
    lex: { rules: [["x", "return 'x';"]] },
    bnf: { S: ["x"] }
});
let errorHash;
errors.yy.parseError = (_message, hash) => {
    errorHash = hash;
    throw new Error("captured");
};
assert.throws(() => errors.parse("?"), /captured/);
assert.equal(errorHash.token, null);
assert.equal(errorHash.expected, undefined);
assert.equal(errorHash.recoverable, undefined);
assert.throws(() => errors.parse("xx"), /captured/);
assert.equal(errorHash.token, "x");
assert.ok(Array.isArray(errorHash.expected));
assert.equal(errorHash.recoverable, undefined);
const recovering = Jison.Parser({
    lex: { rules: [["x", "return 'x';"]] },
    bnf: { S: ["x", "error"] }
});
recovering.yy.parseError = (_message, hash) => {
    errorHash = hash;
    throw new Error("captured");
};
assert.throws(() => recovering.parse("xx"), /captured/);
assert.equal(errorHash.recoverable, true);

const slr = Jison.Generator({ bnf: { S: ["x", ""] } }, { type: "slr" });
assert.ok(Array.isArray(slr.table));
assert.equal(slr.nullable("S"), true);
const ll = Jison.Generator({ bnf: { S: ["x"] } }, { type: "ll" });
assert.deepEqual(ll.table.S.x, [1]);
assert.equal(ll.nullable("S"), false);
assert.equal(typeof ll.generate, "undefined");
assert.throws(() => ll.createParser(), /Calling abstract method/);

import("@ull-esit-pl/jison").then(module => {
    assert.equal(module.default, Jison);
    assert.equal(typeof module.default.Parser, "function");
    assert.equal(module.Parser, undefined);
});
