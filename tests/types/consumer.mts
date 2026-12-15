import Jison from "@ull-esit-pl/jison";
import RegExpLexer from "@ull-esit-pl/jison-lex";

const parser = new Jison.Parser({ bnf: { S: ["x"] } });
parser.lexer = new RegExpLexer({ rules: [["x", "return 'x';"]] });
const result: unknown = parser.parse("x");
const source: string = parser.generateESModule();
void [result, source];
