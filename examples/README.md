# Jison Examples

Run the commands below from this directory after installing Jison's
dependencies. `node ../lib/cli.js` uses the generator in this checkout; if
Jison is installed on your `PATH`, you can use `jison` instead.

## Generating and using a parser

### Default CommonJS parser

For a grammar with an embedded lexer, generate a CommonJS parser and call
its `parse` function:

```sh
node ../lib/cli.js precedence.jison -o precedence-parser.cjs
node -e "console.log(JSON.stringify(require('./precedence-parser.cjs').parse('1 + 2 * 3')))"
# [1,"+",[2,"*",3]]
```

### ESM parser

By default, the CLI generates CommonJS. A `.mjs` extension alone does not
change the format: explicitly select ESM with `-m es6` (or `-m esm`):

```sh
node ../lib/cli.js calculator.jison -m es6 -o calculator.mjs
node use-calculator.mjs
# 14
```

The generated ESM exports `{ parser }`; see
[`use-calculator.mjs`](use-calculator.mjs). Most parsers return their
result rather than printing it. The calculator grammar prints the result as
part of its semantic action.

### CommonJS parser with `parse`

Generate the same calculator as CommonJS and use the exported `parse`
function:

```sh
node ../lib/cli.js calculator.jison -m commonjs -o calculator.cjs
node use-calculator.cjs "2 + 3 * 4"
# 14
```

[`use-calculator.cjs`](use-calculator.cjs) demonstrates `parse`,
`parser`, `Parser`, `main`, and direct execution. The generated
CommonJS module exposes `parse`, `parser`, `Parser`, and `main`; the
ESM module exposes only `parser`.

### TypeScript declarations

To keep declarations beside the generated JavaScript:

```sh
node ../lib/cli.js calculator.jison -m commonjs -o calculator.cjs --types
node ../lib/cli.js calculator.jison -m es6 -o calculator.mjs --types
```

This produces `calculator.d.cts` and `calculator.d.mts`, respectively.
The declarations describe the runtime exports without inferring grammar
actions or external lexers. 

Executable TypeScript consumer samples are provided in
[`use-calculator.cts`](use-calculator.cts) and
[`use-calculator.mts`](use-calculator.mts).

Install `tsx` as a development dependency and run them with 

```
npx tsx use-calculator.cts '5-2-1'
2
```
```
npx tsx use-calculator.mts '5-2*2'
1
```

### Custom `moduleMain`

`moduleMain` is a grammar option for generated CommonJS modules. It replaces
the default `main` function exported by the parser:

[`examples-module-main-parser.jison`](examples-module-main-parser.jison)
contains the grammar. `%options` in the `.jison` format creates boolean
grammar options, so it is not used here to store an arbitrary JavaScript
function. [`use-module-main.cjs`](use-module-main.cjs) passes `moduleMain`
as a second generator option, writes the CommonJS parser, and calls `main`:

```javascript
const fs = require("node:fs");
const Jison = require("../lib/jison");

const grammar = fs.readFileSync("./examples-module-main-parser.jison", "utf8");
const generator = new Jison.Generator(grammar, {
    moduleMain: "function (args) { console.log('moduleMain:', args.join('|')); console.log('parsed:', exports.parser.parse('x')); }"
});

fs.writeFileSync("./module-main-parser.cjs", generator.generateCommonJSModule());

const generated = require("./module-main-parser.cjs");
generated.main(["node", "example", "argument"]);
```

Run it from this directory:

```sh
node use-module-main.cjs
# moduleMain: node|example|argument
# parsed: parsed:x
node module-main-parser.cjs first second
# moduleMain: /path/to/module-main-parser.cjs|first|second
# parsed: parsed:x
```

### Typed parser with `yy` and extra parameters

A TypeScript consumer can assert the result,
`yy`, and extra `parse` parameters explicitly.

The [`typed-parser.json`](typed-parser.json) example demonstrates all three
assertions. It defines `yy.prefix` and a required `suffix` parse parameter:

```typescript
interface ExampleYY {
    prefix: string;
}

const typed = parser as Parser<string, ExampleYY, [suffix: string]>;
typed.yy.prefix = "hello";

const result: string | boolean = typed.parse("x", "!");
console.log(result); // "hello!"
```

Generate and run the CommonJS or ESM version from this directory:

```sh
node ../lib/cli.js typed-parser.json -j -m commonjs -o typed-parser.cjs --types
npx tsx use-typed-parser.cts
# hello!

node ../lib/cli.js typed-parser.json -j -m es6 -o typed-parser.mjs --types
npx tsx use-typed-parser.mts
# hello!
```

### Some grammars do not include a lexer

Some grammars do not include a lexer. Their generated parsers require a
compatible lexer to be supplied before calling `parse`. When a separate
lexer file is provided, pass it as the second positional argument:

```sh
node ../lib/cli.js classy_ast.jison classy.jisonlex -o classy-parser.cjs
node -e "console.log(JSON.stringify(require('./classy-parser.cjs').parse('main { printNat(1); }')))"
```

## Grammar reference

| Grammar | Description and usage |
| --- | --- |
| [`basic.jison`](basic.jison) | Minimal arithmetic grammar for `ZERO` and `PLUS` tokens; no lexer is included. Supply a lexer to parse input. |
| [`basic_lex.jison`](basic_lex.jison) | Addition of natural numbers with an embedded lexer. Generate it as above and try `1 + 2`; successful recognition returns `true`. |
| [`basic2.jison`](basic2.jison) | Minimal nullable grammar for zero or more `x` tokens, without a lexer. Supply a lexer before parsing. |
| [`basic2_lex.jison`](basic2_lex.jison) | The nullable grammar with an embedded lexer. Try an empty string or `x x`. |
| [`calculator.jison`](calculator.jison) | Calculator with precedence, arithmetic operators and functions such as factorial. Generate it with the option `-m es6` and try the program [use-calculator.mjs](use-calculator.mjs) with `2 + 3 * 4`. |
| [`calculator.json`](calculator.json) | Calculator grammar expressed in JSON5, including comments. Generate it with `node ../lib/cli.js calculator.json -o calculator-json.cjs` and call `parse('2 + 3')`; it returns `5`. |
| [`precedence.jison`](precedence.jison) | Natural-number expressions that return an array AST, demonstrating precedence and associativity. See the first example above. |
| [`lambdacalc.jison`](lambdacalc.jison) | Lambda calculus expressions, using `^` or `λ` for abstraction. Generate it and parse `^x.x` to obtain `["LambdaExpr","x",["VarExpr","x"]]`. |
| [`phraser.jison`](phraser.jison) | Separates HTML tags, words and other characters, with optional lexer handlers; by default it returns the reconstructed input. Generate it and parse `<b>Hello</b>`. |
| [`classy.jison`](classy.jison) | ClassyLang syntax recognizer for classes, methods and expressions. Pair it with [`classy.jisonlex`](classy.jisonlex), as above; successful recognition returns `true`. |
| [`classy_ast.jison`](classy_ast.jison) | ClassyLang grammar with semantic actions that return an AST. Use it with `classy.jisonlex` as shown above. |
| [`nv_classy_ast.jison`](nv_classy_ast.jison) | ClassyLang AST variant demonstrating named semantic values and aliases. Use it with `classy.jisonlex`; it also prints the AST. |
| [`dism.jison`](dism.jison) | Grammar for a small assembly-like instruction language, including labels and an empty instruction list. It has no lexer; supply one matching its tokens. |
| [`dism_lr0.jison`](dism_lr0.jison) | Left-recursive, non-empty instruction-list variant of the DISM grammar. It also needs a lexer. |
| [`reduce_conflict.jison`](reduce_conflict.jison) | Grammar illustrating a reduce/reduce conflict with LALR; LR(1) distinguishes the contexts. It has no lexer and is useful for studying parser generation and conflicts. |
| [`semwhitespace.jison`](semwhitespace.jison) | Indentation-sensitive statements using `INDENT`/`DEDENT` and a token stack. Pass [`semwhitespace_lex.jison`](semwhitespace_lex.jison) as the lexer file; the parser prints an AST. [`semwhitespace_ex.src`](semwhitespace_ex.src) intentionally contains indentation errors. |
| [`ansic.jison`](ansic.jison) | ANSI C syntax grammar. Generate it to study its parser, or supply a compatible C lexer to parse source code. |
| [`jscore.jison`](jscore.jison) | JavaScript grammar derived from JavaScriptCore. Generate it to study the grammar, or supply a compatible lexer; it is not a standalone JavaScript parser. |
| [`tikiwikiparser.jison`](tikiwikiparser.jison) | Tiki Wiki markup grammar with an embedded lexer. Its actions depend on an external `parserlib` that must be provided by the surrounding application. |
| [`inherited.y`](inherited.y) | Declaration grammar demonstrating inherited semantic values with `$0` and `$-1`. Generate it and parse `global integer a,b` to print the inherited class and type. |
| [`json.js`](json.js) | JavaScript definition of a JSON recognition grammar. Run `node json.js > jsoncheck.cjs`, then call `require('./jsoncheck.cjs').parse(input)`. |
| [`json_ast.js`](json_ast.js) | JSON grammar with actions that build JavaScript values. Run `node json_ast.js > jsonparse.cjs`, then call `require('./jsonparse.cjs').parse(input)`. |

[`classy_test.src`](classy_test.src) is an additional ClassyLang input.
Generated parsers are ordinary files; remove them when they are no longer
needed. See the [main README](../README.md) for the complete CLI and API
documentation.
