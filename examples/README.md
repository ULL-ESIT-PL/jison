# Jison Examples

The generated API reference is published at
[https://ull-esit-pl.github.io/jison/](https://ull-esit-pl.github.io/jison/).

Run the commands below from this directory after installing Jison's
dependencies. `node ../lib/cli.js` uses the generator in this checkout; if
Jison is installed on your `PATH`, you can use `jison` instead.

## Generating and using a parser

### Testing a Default CommonJS parser

For a grammar with an embedded lexer, generate a CommonJS parser and call
its `parse` function:

```sh
node ../lib/cli.js precedence.jison -o precedence-parser.cjs
node -e "console.log(JSON.stringify(require('./precedence-parser.cjs').parse('1 + 2 * 3')))"
# [1,"+",[2,"*",3]]
```

The generated CommonJS parser can also parse a literal directly and print
the result as formatted JSON:

```sh
node precedence-parser.cjs --string '1 + 2 * 3'
```

Pass a filename instead of `--string` to read that file, 

```sh
echo '2 + 3 * 4' > input.txt
node precedence-parser.cjs input.txt
```
or use `-` for stdin:

```sh
echo '2 + 3 * 4' | node precedence-parser.cjs -
```

Grammar actions that print output will still print it independently.

### ESM parser

By default, the CLI generates CommonJS. A `.mjs` extension alone does not
change the format: explicitly select ESM with `-m es6` (or `-m esm`):

```sh
node ../lib/cli.js calculator.jison -m es6 -o calculator.mjs
node use-calculator.mjs
# 14
```

The generated ESM exports `{ parser }`; see
[`use-calculator.mjs`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/use-calculator.mjs). Most parsers return their
result rather than printing it. The calculator grammar prints the result as
part of its semantic action.

You can test the ESM parser interactively with Node.js REPL:

```sh 
➜  examples git:(master) node
> const { parser } = await import("./calculator.mjs")
> parser.parse("5+3")
8
> parser.main // The current version of Jison does not provide a `main` method for ESM parsers; 
undefined
```
You can run a one-liner with `node --input-type=module` (or set `"type": "module"` in `package.json`) to import the parser and call `parse`:

```
node --input-type=module -e "import {parser} from './calculator.mjs'; parser.parse('2+3');"  
```

### CommonJS parser with `parse`

Generate the same calculator as CommonJS and use the exported `parse`
function:

```sh
node ../lib/cli.js calculator.jison -m commonjs -o calculator.cjs
node use-calculator.cjs "2 + 3 * 4"
# 14
```

[`use-calculator.cjs`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/use-calculator.cjs) demonstrates `parse`,
`parser`, `Parser`, `main`, and direct execution. The generated
CommonJS module exposes `parse`, `parser`, `Parser`, and `main`; the
ESM module exposes only `parser`.

The CommonJS `main` function accepts a file name, `-` for standard input,
or `--string` followed by a literal:

```sh
echo "2 + 3 * 4" | node calculator.cjs -
```
or
```sh
node calculator.cjs --string "2 + 3 * 4"
```
The calculator grammar prints its result as an action; direct execution also
prints the parser's return value.

### Programmatic API

[`generate-calculator.cjs`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/generate-calculator.cjs) demonstrates direct parsing
and generation with `Jison.Parser` and `Jison.Generator`:

```sh
node generate-calculator.cjs
# 14
# Generated: .../calculator.cjs
# Generated: .../calculator.mjs
```

The example loads `calculator.jison`, creates an executable parser directly,
and writes a CommonJS and an ESM parser from separate generators.

### Converting a grammar string to JSON

To convert a grammar file with the CLI instead of generating a parser:

```sh
node ../lib/cli.js -J calculator.jison
node ../lib/cli.js -J classy.jison classy.jisonlex -o classy.json
```

Without `-o`, JSON is printed to stdout. A separate lexer replaces an
embedded one. See the [CLI documentation](../README.md#converting-a-grammar-to-json)
for stdin and JSON input.

[`grammar-to-json.cjs`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/grammar-to-json.cjs)
uses `ebnf-parser.parse()` to convert a Jison grammar string into a JavaScript
grammar object, then prints it as JSON:

```sh
node grammar-to-json.cjs
```

The object contains `lex` and `bnf` properties and can be passed to
`new Jison.Parser(grammar)`, as in
[`mygenerator.cjs`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/mygenerator.cjs).
`ebnf-parser` is a separate package, not an export of Jison. Although it is a
Jison dependency in this checkout, applications that import it directly
should install it as their own dependency:

```sh
npm install ebnf-parser
```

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
[`use-calculator.cts`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/use-calculator.cts) and
[`use-calculator.mts`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/use-calculator.mts).

### Independent consumer

The repository also includes a temporary-project smoke test:

```sh
npm run test:consumer
```

It packs Jison and `jison-lex`, installs both tarballs in a temporary consumer,
generates CommonJS and ESM parsers, verifies the runtime API, and compiles
standalone parser declarations without keeping Jison in that second project.

Install `tsx` as a development dependency and run them with 

```
npx tsx use-calculator.cts '5-2-1'
2
```
```
npx tsx use-calculator.mts '5-2*2'
1
```

### Typed parser with `yy` and extra parameters

A TypeScript consumer can assert the result,
`yy`, and extra `parse` parameters explicitly.

The [`typed-parser.json`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/typed-parser.json) example demonstrates all three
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
| [`basic.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/basic.jison) | Minimal arithmetic grammar for `ZERO` and `PLUS` tokens; no lexer is included. Supply a lexer to parse input. |
| [`basic_lex.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/basic_lex.jison) | Addition of natural numbers with an embedded lexer. Generate it as above and try `1 + 2`; successful recognition returns `true`. |
| [`basic2.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/basic2.jison) | Minimal nullable grammar for zero or more `x` tokens, without a lexer. Supply a lexer before parsing. |
| [`basic2_lex.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/basic2_lex.jison) | The nullable grammar with an embedded lexer. Try an empty string or `x x`. |
| [`calculator.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/calculator.jison) | Calculator with precedence, arithmetic operators and functions such as factorial. Generate it with the option `-m es6` and try the program [use-calculator.mjs](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/use-calculator.mjs) with `2 + 3 * 4`. |
| [`calculator.json`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/calculator.json) | Calculator grammar expressed in JSON5, including comments. Generate it with `node ../lib/cli.js calculator.json -o calculator-json.cjs` and call `parse('2 + 3')`; it returns `5`. |
| [`precedence.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/precedence.jison) | Natural-number expressions that return an array AST, demonstrating precedence and associativity. See the first example above. |
| [`lambdacalc.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/lambdacalc.jison) | Lambda calculus expressions, using `^` or `λ` for abstraction. Generate it and parse `^x.x` to obtain `["LambdaExpr","x",["VarExpr","x"]]`. |
| [`phraser.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/phraser.jison) | Separates HTML tags, words and other characters, with optional lexer handlers; by default it returns the reconstructed input. Generate it and parse `<b>Hello</b>`. |
| [`ctypedef.jison`](ctypedef/ctypedef.jison) | Demonstrates the use of `parser.yy` to share state between the parser and the lexer and the [host program](ctypedef/use-ctypedef.cjs)|
| [`classy.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/classy.jison) | ClassyLang syntax recognizer for classes, methods and expressions. Pair it with [`classy.jisonlex`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/classy.jisonlex), as above; successful recognition returns `true`. |
| [`classy_ast.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/classy_ast.jison) | ClassyLang grammar with semantic actions that return an AST. Use it with `classy.jisonlex` as shown above. |
| [`classy_test.src`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/classy_test.src) | is an additional ClassyLang input. |
| [`nv_classy_ast.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/nv_classy_ast.jison) | ClassyLang AST variant demonstrating named semantic values and aliases. Use it with `classy.jisonlex`; it also prints the AST. |
| [`dism.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/dism.jison) | Grammar for a small assembly-like instruction language, including labels and an empty instruction list. It has no lexer; supply one matching its tokens. |
| [`dism_lr0.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/dism_lr0.jison) | Left-recursive, non-empty instruction-list variant of the DISM grammar. It also needs a lexer. |
| [`reduce_conflict.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/reduce_conflict.jison) | Grammar illustrating a reduce/reduce conflict with LALR; LR(1) distinguishes the contexts. It has no lexer and is useful for studying parser generation and conflicts. |
| [`semwhitespace/semwhitespace.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/semwhitespace/semwhitespace.jison) | Indentation-sensitive statements using `INDENT`/`DEDENT` and a token stack. Pass [`semwhitespace/semwhitespace_lex.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/semwhitespace/semwhitespace_lex.jison) as the lexer file; the parser prints an AST. [`semwhitespace/semwhitespace_valid.src`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/semwhitespace/semwhitespace_valid.src) is valid; [`semwhitespace/semwhitespace_ex.src`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/semwhitespace/semwhitespace_ex.src) has a syntax error; [`semwhitespace/semwhitespace_bad_dedent.src`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/semwhitespace/semwhitespace_bad_dedent.src) has an inconsistent dedent. |
| [`ansic.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/ansic.jison) | ANSI C syntax grammar. Generate it to study its parser, or supply a compatible C lexer to parse source code. |
| [`jscore.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/jscore.jison) | JavaScript grammar derived from JavaScriptCore. Generate it to study the grammar, or supply a compatible lexer; it is not a standalone JavaScript parser. |
| [`tikiwikiparser.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/tikiwikiparser.jison) | Tiki Wiki markup grammar with an embedded lexer. Its actions depend on an external `parserlib` that must be provided by the surrounding application. |
| [`inherited.y`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/inherited.y) | Declaration grammar demonstrating inherited semantic values with `$0` and `$-1`. Generate it and parse `global integer a,b` to print the inherited class and type. |
| [`json.js`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/json.js) | JavaScript definition of a JSON recognition grammar. Run `node json.js > jsoncheck.cjs`, then call `require('./jsoncheck.cjs').parse(input)`. |
| [`json_ast.js`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/json_ast.js) | JSON grammar with actions that build JavaScript values. Run `node json_ast.js > jsonparse.cjs`, then call `require('./jsonparse.cjs').parse(input)`. |

Generated parsers are ordinary files; remove them when they are no longer
needed. 

See the [main README](../README.md) for the complete CLI and API
documentation.

### Using the .yy attribute

See folder [ctypedef](ctypedef) for an example of using `parser.yy` to share state between the parser and the lexer.
It illustrates the classical C lexer hack, where the lexer needs to know which identifiers are types and which are variables. The parser maintains a set of type names in `parser.yy.types`, and the lexer checks that set to return either `TYPENAME` or `ID`. The parser also maintains a symbol table in `parser.yy.symbols` and an output array in `parser.yy.out`.

### Semantic whitespace example

See folder [semwhitespace](semwhitespace) for an example of a lexer and parser that handle semantic whitespace with indentation-sensitive statements. 