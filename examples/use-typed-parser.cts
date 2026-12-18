import generated = require("./typed-parser.cjs");

interface ExampleYY {
    prefix: string;
}

const typed = generated.parser as generated.Parser<string, ExampleYY, [suffix: string]>;
typed.yy.prefix = "hello";

const result: string | boolean = typed.parse("x", "!");
console.log(result);
