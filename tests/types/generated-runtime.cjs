const assert = require("node:assert/strict");
const path = require("node:path");
const commonjs = require("./typed-cjs.cjs");
const commonjsJs = require("./commonjs/parser.js");

assert.deepEqual(Object.keys(commonjs).sort(), ["Parser", "main", "parse", "parser"]);
commonjs.parser.yy.prefix = "a";
assert.equal(commonjs.parse("x", "?"), "a?");
assert.equal(commonjs.main(["jison", path.join(__dirname, "input.txt")]), "a!");
assert.equal(new commonjs.Parser().parse("x", "!"), "undefined!");
assert.equal(typeof commonjsJs.parse, "function");
["./exports.cjs", "./Object.cjs"].forEach(file => {
    const generated = require(file);
    assert.deepEqual(Object.keys(generated).sort(), ["Parser", "main", "parse", "parser"]);
    generated.parser.yy.prefix = "c";
    assert.equal(generated.parse("x", "?"), "c?");
    assert.equal(generated.main(["jison", path.join(__dirname, "input.txt")]), "c!");
});

Promise.all([import("./typed-esm.mjs"), import("./esm/parser.js"), import("./external.mjs")])
    .then(([esm, esmJs, external]) => {
        assert.deepEqual(Object.keys(esm), ["parser"]);
        esm.parser.yy.prefix = "b";
        assert.equal(esm.parser.parse("x", "?"), "b?");
        assert.equal(new esm.parser.Parser().parse("x", "!"), "undefined!");
        assert.equal(typeof esmJs.parser.parse, "function");
        assert.equal(external.parser.lexer, undefined);
        external.parser.lexer = {
            options: { mode: "custom" },
            yylloc: { range: [0, 1] },
            setInput() { this.tokens = ["x"]; },
            lex() { return this.tokens.shift(); }
        };
        assert.equal(external.parser.parse("x"), 42);
        external.parser.lexer.options.ranges = true;
        assert.equal(external.parser.parse("x"), 42);
    });
