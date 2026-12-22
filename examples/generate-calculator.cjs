// generate-calculator.cjs
const fs = require("node:fs");
const path = require("node:path");
const Jison = require("../lib/jison");

const grammarFile = path.join(__dirname, "calculator.jison");
const commonJSFile = path.join(__dirname, "calculator.cjs");
const esmFile = path.join(__dirname, "calculator.mjs");
const grammar = fs.readFileSync(grammarFile, "utf8");

const parser = new Jison.Parser(grammar);
console.log(parser.parse("2 + 3 * 4"));

const commonJSGenerator = new Jison.Generator(grammar, {
    moduleType: "commonjs"
});
fs.writeFileSync(
    commonJSFile,
    commonJSGenerator.generateCommonJSModule()
);

const esmGenerator = new Jison.Generator(grammar, {
    moduleType: "esm"
});
fs.writeFileSync(
    esmFile,
    esmGenerator.generateESModule()
);

console.log("Generated:", commonJSFile);
console.log("Generated:", esmFile);
