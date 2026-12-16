import { parser, type Parser } from "./typed-esm.mjs";

const typed = parser as Parser<string>;
const result: string | boolean = typed.parse("x");
void result;
