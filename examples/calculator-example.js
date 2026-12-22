/**
 * @module CalculatorExample
 * @description
 * Complete calculator example based on `examples/calculator.jison`.
 *
 * Generate and run the parser from the `examples` directory:
 *
 * ```sh
 * node ../lib/cli.js calculator.jison -o calculator.cjs
 * echo "2 + 3 * 4" | node calculator.cjs -
 * # 14
 * ```
 *
 * To generate an ESM parser:
 *
 * ```sh
 * node ../lib/cli.js calculator.jison -m es6 -o calculator.mjs
 * node use-calculator.mjs "2 + 3 * 4"
 * # 14
 * ```
 *
 * The CommonJS module exports `parser`, `Parser`, `parse`, and `main`.
 * The ESM module exports only `parser`.
 *
 * The programmatic API is demonstrated by `examples/generate-calculator.cjs`.
 * It creates an executable parser with `Jison.Parser`, then uses
 * `Jison.Generator` to write CommonJS and ESM sources.
 *
 * The calculator can also be paired with standalone declarations:
 *
 * ```sh
 * node ../lib/cli.js calculator.jison -m commonjs -o calculator.cjs --types
 * node ../lib/cli.js calculator.jison -m es6 -o calculator.mjs --types
 * npx tsx use-calculator.cts
 * npx tsx use-calculator.mts
 * ```
 *
 * These commands generate `calculator.d.cts` and `calculator.d.mts`.
 * `use-calculator.cts` and `use-calculator.mts` show how to assert the
 * result type explicitly; Jison does not infer it from grammar actions.
 *
 * An independent tarball consumer is verified with:
 *
 * ```sh
 * npm run test:consumer
 * ```
 */

/**
 * Represents the CommonJS exports of a generated calculator parser.
 * @typedef {Object} CalculatorCommonJSModule
 * @property {Object} parser Parser instance.
 * @property {Function} Parser Constructor for another parser instance.
 * @property {function(string, ...unknown): unknown} parse Parse an expression.
 * @property {function(Array<string>): unknown} main Execute against a file or stdin (`-`).
 */

/**
 * Parses a calculator expression from the generated CommonJS module.
 * @param {string} expression Expression to evaluate.
 * @param {CalculatorCommonJSModule} generated Generated CommonJS module.
 * @returns {unknown} Parser result.
 * @example
 * const generated = require("./calculator.cjs");
 * const result = parseCalculator("2 + 3 * 4", generated);
 * console.log(result);
 */
function parseCalculator(expression, generated) {
    return generated.parse(expression);
}

module.exports = { parseCalculator };
