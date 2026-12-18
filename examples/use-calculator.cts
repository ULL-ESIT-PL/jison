import generated = require("./calculator.cjs");

const typed = generated.parser as generated.Parser<number, Record<string, unknown>, []>;
const result: number | boolean = typed.parse("2 + 3");
void result;
