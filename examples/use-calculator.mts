import { parser, type Parser } from "./calculator.mjs";

const input = "2 + 3 * 8";
const typed = parser as Parser<number, Record<string, unknown>, []>;
const result: number | boolean = typed.parse(input);
void result;
