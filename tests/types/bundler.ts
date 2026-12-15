import Jison from "@ull-esit-pl/jison";

const parser = Jison.Parser({ bnf: { S: ["x"] } });
const result: unknown = parser.parse("x");
void result;
