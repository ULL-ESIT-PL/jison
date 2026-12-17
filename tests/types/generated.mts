import { parser, type Parser } from "./typed-esm.mjs";
import { parser as jsParser } from "./esm/parser.js";
import { parser as external } from "./external.mjs";
import * as module from "./typed-esm.mjs";

const typed = parser as Parser<number, { count: number }, [factor: number]>;
typed.yy.count = 1;
const result: number | boolean = typed.parse("x", 2);
const another = new parser.Parser();
external.lexer = {
    setInput(_input) {},
    lex() { return "x"; },
    begin(_condition) {}
};
interface CustomLexerOptions { mode: string }
const namedOptions: CustomLexerOptions = { mode: "custom" };
external.lexer = { setInput() {}, lex() { return "x"; }, options: namedOptions };
const customLexer = {
    setInput() {},
    lex() { return "x"; },
    options: { mode: "custom" }
};
external.lexer = customLexer;
external.lexer = { setInput() {}, lex() { return "x"; }, options: { mode: "custom" } };
const lexerRanges: boolean | undefined = external.lexer.options?.ranges;
// @ts-expect-error ESM exports no runtime Parser constructor
new module.Parser();
// @ts-expect-error ESM exports no top-level parse
module.parse("x");
// @ts-expect-error ESM exports no CommonJS main
module.main([]);
jsParser.parse("x");
void [result, another, lexerRanges];
