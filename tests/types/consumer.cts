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
    const recoverable: boolean | undefined = hash.recoverable;
    const line: number | undefined = hash.line;
    // @ts-expect-error lexical errors have no expected tokens
    hash.expected.join(", ");
    if (hash.token !== null) {
        const expected: string[] = hash.expected;
        const syntactic: Jison.SyntaxErrorHash = hash;
        void [expected, syntactic];
    } else {
        const lexical: Jison.LexicalErrorHash = hash;
        void lexical;
    }
    void [recoverable, line];
};
parser.lexer = {
    setInput(_input, yy) {
        if (yy) {
            // @ts-expect-error parser.yy may not have initialized prefix
            yy.prefix.toUpperCase();
            yy.prefix?.toUpperCase();
        }
    },
    lex() { return undefined; }
};
parser.lexer = new RegExpLexer<string, Partial<{ prefix: string }>>({ rules: [["x", "return 'x';"]] });
parser.lexer = new RegExpLexer({ rules: [["x", "return 'x';"]] });
// @ts-expect-error the parser may pass an incomplete yy to the lexer
parser.lexer = new RegExpLexer<string, { prefix: string }>({ rules: [["x", "return 'x';"]] });
const strictLexer: Jison.Lexer<string, { prefix: string }> = {
    // @ts-expect-error a lexer must accept partially initialized yy
    setInput(_input: string, yy?: { prefix: string }) { void yy; },
    lex() { return "x"; }
};
const optionalLexer: Jison.Lexer = {
    setInput() {},
    lex() { return "x"; },
    begin(_state) {},
    yylloc: {}
};
parser.lexer = optionalLexer;
interface CustomLexerOptions { mode: string }
const inferredOptionsLexer = {
    setInput() {},
    lex() { return "x"; },
    options: { mode: "custom" }
};
parser.lexer = inferredOptionsLexer;
const namedOptions: CustomLexerOptions = { mode: "custom" };
parser.lexer = { setInput() {}, lex() { return "x"; }, options: namedOptions };
parser.lexer = { setInput() {}, lex() { return "x"; }, options: { mode: "custom" } };
const literalOptionsLexer: Jison.Lexer = {
    setInput() {},
    lex() { return "x"; },
    options: { mode: "custom", ranges: true }
};
parser.lexer = literalOptionsLexer;
const lexerRanges: boolean | undefined = literalOptionsLexer.options?.ranges;
const invalidOptionsLexer: Jison.Lexer = {
    setInput() {},
    lex() { return "x"; },
    // @ts-expect-error ranges must be a boolean when present
    options: { mode: "custom", ranges: "yes" }
};
interface InvalidLexerOptions { ranges: string }
const invalidNamedOptions: InvalidLexerOptions = { ranges: "yes" };
// @ts-expect-error named options with incompatible ranges are rejected
parser.lexer = { setInput() {}, lex() { return "x"; }, options: invalidNamedOptions };
const source: string = parser.generate({ moduleType: "esm" });
const declaration: string = parser.generateTypes("esm");
// @ts-expect-error declarations do not support AMD
parser.generateTypes("amd");
const another = new parser.Parser();
another.parse("x", "b");
// @ts-expect-error Parser instances created by parser.Parser have no generation methods
another.generate();

const unknownParser = Jison.Parser("%% S : x ;");
const unknownResult: unknown = unknownParser.parse("x");
// @ts-expect-error default result is unknown
const invalid: string = unknownParser.parse("x");

const generator = new Jison.Generator({ bnf: { S: ["x"] } });
generator.lexer = inferredOptionsLexer;
const generated: string = generator.generate();
const generatedDeclaration: string = generator.generateTypes();
const generatedParser = generator.createParser();
const lrTable: Jison.LRTable = generator.table;
const lrNullable: boolean = generator.nullable(["S"]);
const ll = Jison.Generator({ bnf: { S: ["x"] } }, { type: "ll" });
const llFromGrammar = new Jison.Generator({ bnf: { S: ["x"] }, options: { type: "ll" } });
const llTable: Jison.LLTable = ll.table;
const llNullable: boolean = ll.nullable("S");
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
const inferredGrammar = {
    lex: { rules: [["x", "return 'x';"]] },
    bnf: { S: [["x", "return $1;"]] }
} satisfies Jison.Grammar;
new Jison.Parser(inferredGrammar);
new Jison.Generator(inferredGrammar).generate();

const unknownGenerator = new Jison.Generator(grammar);
// @ts-expect-error an explicitly typed Grammar can select LL at runtime
unknownGenerator.generate();
if ("generate" in unknownGenerator) {
    unknownGenerator.generate();
}
new Jison.Generator(grammar, { type: "lalr" }).generate();

const subpathParser = new Subpath.Parser(grammar);
const self: typeof Jison = Jison.Jison;
void [ruleGrammar, result, unchecked, source, declaration, unknownResult, invalid, generated,
    generatedDeclaration, generatedParser, lrTable, lrNullable, llTable, llNullable, strictLexer,
    lexerRanges, invalidOptionsLexer,
    subpathParser, self];
