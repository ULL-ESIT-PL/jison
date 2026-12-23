# @ull-esit-pl/jison

**Documentation version:** {{VERSION}}

Jison generates JavaScript parsers from context-free grammars and provides
both a CLI and a programmatic API.

## Documentation

- [Installation and API](https://github.com/ULL-ESIT-PL/jison/blob/master/README.md)
- [Executable examples](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/README.md)
- [Calculator grammar](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/calculator.jison)
- [Programmatic calculator example](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/generate-calculator.cjs)
- [Convert a grammar string to JSON](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/README.md#converting-a-grammar-string-to-json)
- [Generated parser TypeScript consumers](https://github.com/ULL-ESIT-PL/jison/tree/master/examples)
- [Independent package-consumer test](https://github.com/ULL-ESIT-PL/jison/blob/master/tests/types/run.js)

## Public API

Open each implementation in the generated source view:

- [`Jison.Parser`](lib_jison.js.html): creates an executable parser from a grammar.
- [`Jison.Generator`](lib_jison.js.html): builds parser tables and generates CommonJS, ESM, AMD or
  plain JavaScript output.
- [`generateTypes`](lib_jison.js.html): generates standalone TypeScript declarations.
- [`cli.main`](lib_cli.js.html): programmatic entry point for command-line generation.

## Formats

Generated parsers support CommonJS and ESM:

- [CommonJS](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/README.md#commonjs-parser-with-parse) exports `parser`, `Parser`, `parse`, and `main`.
- [ESM](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/README.md#esm-parser) exports only `parser`.
- The [CLI](https://github.com/ULL-ESIT-PL/jison/blob/master/README.md#usage-full-cli-option-list) accepts `-o`, `-m`, `--types`, `--to-json`, and `-` for stdin.
