import { parser, type Parser } from "./calculator.mjs";

const typed = parser as Parser<number, Record<string, unknown>, []>;
const result: number | boolean = typed.parse("2 + 3");
void result;
