import Jison = require("@ull-esit-pl/jison");
import RegExpLexer = require("@ull-esit-pl/jison-lex");
import Subpath = require("@ull-esit-pl/jison/lib/jison");

const grammar: Jison.Grammar = {
    lex: { rules: [["x", "return 'x';"]] },
    bnf: { S: [["x", "return yy.prefix + suffix;"]] },
    parseParams: ["suffix"]
};
const ruleGrammar: Jison.Grammar = {
    operators: [["left", "+"]],
    bnf: { S: [["x", { prec: "+" }], [["S", "+", "S"], "$$ = $1;", { prec: "+" }]] }
};
const parser = new Jison.Parser<string, { prefix: string }, [suffix: string]>(grammar);
parser.yy.prefix = "a";
const result: string | boolean = parser.parse("x", "b");
// @ts-expect-error a semantic action may return a boolean
const unchecked: string = parser.parse("x", "b");
// @ts-expect-error the declared extra parameter is required
parser.parse("x");
// @ts-expect-error the declared extra parameter is a string
parser.parse("x", 1);
parser.yy.parseError = (_message, hash) => {
    const recoverable: boolean = hash.recoverable;
    const line: number | undefined = hash.line;
    void [recoverable, line];
};
parser.lexer = {
    setInput(_input) {},
    lex() { return undefined; }
};
parser.lexer = new RegExpLexer<string, { prefix: string }>({ rules: [["x", "return 'x';"]] });
parser.lexer = new RegExpLexer({ rules: [["x", "return 'x';"]] });
const optionalLexer: Jison.Lexer = {
    setInput() {},
    lex() { return "x"; },
    begin(_state) {},
    yylloc: {}
};
parser.lexer = optionalLexer;
const source: string = parser.generate({ moduleType: "esm" });
const another = new parser.Parser();
another.parse("x", "b");
// @ts-expect-error Parser instances created by parser.Parser have no generation methods
another.generate();

const unknownParser = Jison.Parser("%% S : x ;");
const unknownResult: unknown = unknownParser.parse("x");
// @ts-expect-error default result is unknown
const invalid: string = unknownParser.parse("x");

const generator = new Jison.Generator({ bnf: { S: ["x"] } });
const generated: string = generator.generate();
const generatedParser = generator.createParser();
const ll = Jison.Generator({ bnf: { S: ["x"] } }, { type: "ll" });
const llFromGrammar = new Jison.Generator({ bnf: { S: ["x"] }, options: { type: "ll" } });
// @ts-expect-error LL generators do not implement generate
ll.generate();
// @ts-expect-error LL also remains LL when selected through grammar options
llFromGrammar.generate();
const lr = new Jison.Generator(
    { bnf: { S: ["x"] }, options: { type: "ll" } },
    { type: "lr" }
);
lr.generate();
const direct = new Jison.LR0Generator({ bnf: { S: ["x"] } });
direct.generate();
const subpathParser = new Subpath.Parser(grammar);
const self: typeof Jison = Jison.Jison;
void [ruleGrammar, result, unchecked, source, unknownResult, invalid, generated, generatedParser, subpathParser, self];
