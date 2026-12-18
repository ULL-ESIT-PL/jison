import { parser, type Parser } from "./typed-parser.mjs";

interface ExampleYY {
    prefix: string;
}

const typed = parser as Parser<string, ExampleYY, [suffix: string]>;
typed.yy.prefix = "hello";

const result: string | boolean = typed.parse("x", "!");
console.log(result);
