// Compile with `npx jison calculator.jison -o calculator.cjs --module-type commonjs`
// Or `../lib/cli.js calculator.jison -o calculator.cjs --module-type commonjs`
// Run with `npx npx tsx use-calculator.cts`
import generated = require("./calculator.cjs");

const input = process.argv[2] || "2 + 3 * 8";

const typed = generated.parser as generated.Parser<number, Record<string, unknown>, []>;
const result: number | boolean = typed.parse(input);
void result;
