const fs = require("node:fs");
const Jison = require("../lib/jison");

const grammar = fs.readFileSync(
    "./examples-module-main-parser.jison",
    "utf8"
);
const generator = new Jison.Generator(grammar, {
    moduleMain: "function (args) { console.log('moduleMain:', args.join('|')); console.log('parsed:', exports.parser.parse('x')); }"
});

fs.writeFileSync(
    "./module-main-parser.cjs",
    generator.generateCommonJSModule()
);

const generated = require("./module-main-parser.cjs");
generated.main(["node", "example", "argument"]);
