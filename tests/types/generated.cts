import { parser, Parser, parse, main } from "./typed-cjs.cjs";
import { parser as jsParser } from "./commonjs/parser.js";
import { parse as parseExports } from "./exports.cjs";
import { parse as parseObject } from "./Object.cjs";
import type { Lexer } from "./typed-cjs.cjs";

const unknownResult: unknown = parse("x", "!");
const exportsResult: unknown = parseExports("x");
const objectResult: unknown = parseObject("x");
// @ts-expect-error semantic-action results are unknown by default
const unchecked: string = parse("x");
const typed = parser as Parser<string, { prefix: string }, [suffix: string]>;
typed.yy.prefix = "hello";
const result: string | boolean = typed.parse("x", "!");
// @ts-expect-error acceptance or abortion can return boolean
const resultOnly: string = typed.parse("x", "!");
// @ts-expect-error the declared extra parameter is required
typed.parse("x");
const lexer: Lexer<string, { prefix: string }> = {
    setInput(_input, yy) {
        // @ts-expect-error yy can be partially initialized
        if (yy) yy.prefix.toUpperCase();
    },
    lex() { return "x"; }
};
typed.lexer = lexer;
const instance = new Parser();
const nested = new parser.Parser();
main(["jison", "input.txt"]);
jsParser.parse("x");
void [unknownResult, exportsResult, objectResult, unchecked, result, resultOnly, instance, nested];
