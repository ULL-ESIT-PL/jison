# Jison

## An API for creating parsers in JavaScript

The generated API reference is published at
[https://ull-esit-pl.github.io/jison/](https://ull-esit-pl.github.io/jison/).

Jison generates bottom-up parsers in JavaScript. Its API is similar to [Bison](https://www.gnu.org/software/bison/manual/bison.html)'s, hence the name. It supports many of Bison's major features, plus some of its own. If you are new to parser generators such as Bison, and Context-free Grammars in general, a [good introduction][1] is found in the [Bison manual](https://www.gnu.org/software/bison/manual/bison.html). If you already know Bison, Jison should be easy to pickup.

Briefly, Jison takes a JSON encoded grammar or Bison style grammar and outputs a JavaScript file capable of parsing the language described by that grammar. You can then use the generated script to parse inputs and accept, reject, or perform actions based on the input.


## Goals of @ull-esit-pl/jison

The original version of Jison can be found at https://github.com/zaach/jison. Its last release dates back to 2017.
Other versions exist, such as the one found at https://github.com/AlaSQL/jisons,
which is distributed as an npm package under the name
https://www.npmjs.com/package/jisons. Its only and final release is over 7 years old. 
This fork has been created as an effort to keep Jison updated to the latest JS standards and features.

### Other Projects with similar goals

- https://github.com/ericprud/ts-jison. There is a fork at https://github.com/ULL-ESIT-PL/ts-jison

  I have an example of usage of ericprud/ts-jison at repo https://github.com/ULL-ESIT-PL/hello-jison-ts


## Installation

@ull-esit-pl/jison requires Node.js `^20.19.0`, `^22.13.0`, or `>=24`. Node.js 24 is a
supported choice.

### Installing from GitHub repository

The easiest way to install @ull-esit-pl/jison from the GitHub repository using [npm](https://docs.npmjs.com/):

```
npm install  https://github.com/ULL-ESIT-PL/jison.git
```

### Installing from GitHub Registry

Alternatively, [@ull-esit-pl/jison](https://github.com/ULL-ESIT-PL/jison) is allocated in the GitHub Registry and can be installed for [Node](https://nodejs.org/docs/latest/api/) using [`npm`](https://docs.npmjs.com/) configuring first these two steps:

1. Set up your npm registry to point to associate the `@ull-esit-pl` scope with the GitHub Registry via a `.npmrc` file in your project root or in your home directory `~/.npmrc`:

    ```console
    ➜  jison git:(master) cat .npmrc
    ```

    ```ini
    # Configure npm to use GitHub Packages for @ull-esit-pl scope
    @ull-esit-pl:registry=https://npm.pkg.github.com
    # See the .env file for the actual token value
    //npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
    ```
2. Set up the environment variable `NODE_AUTH_TOKEN` with the appropriate token created at GitHub (https://github.com/setttings/tokens). Set the token with at least the `read:packages` scope to be able to install the package, and with the `write:packages` scope if you want to publish new versions of your packages.

Then you can install `@ull-esit-pl/jison` with the usual command:

```
    npm install @ull-esit-pl/jison 
```
## Usage: Full cli option list

    Usage: jison [file] [lexfile] [options]

    Arguments:
    file                      file containing a grammar (omit or use "-" for stdin)
    lexfile                   file containing a lexical grammar

    Options:
    -V, --version             output the version number
    -j, --json                force jison to expect a grammar in JSON format
    -J, --to-json             output the parsed grammar as JSON instead of generating a parser
    -o, --outfile <FILE>      output filename (also the base module name for a generated parser)
    -t, --debug               Debug mode
    -m, --module-type <TYPE>  The type of module to generate (commonjs, amd, js, es6, esm)
                                (default: "commonjs")
    --module-name <NAME>      Identifier for the generated parser (only for commonjs and js)
    -p, --parser-type <TYPE>  The type of algorithm to use for the parser
                                (lr0, slr, lalr, lr; default: lalr)
    --types                   Generate a TypeScript declaration alongside the parser (requires
                                -o)
    -h, --help                display help for command


## Usage from the command line

Clone the github repository for examples:

    git clone https://github.com/ULL-ESIT-PL/jison.git
    cd jison/examples

Now you're ready to generate some parsers (see [examples/calculator.jison](examples/calculator.jison)):

    jison calculator.jison -o calculator.cjs

This will generate a CommonJS module named`calculator.js` in your current working directory containing the generated parser. 
For CommonJS modules, Jison provides a simple `main` to test
the parser from the command line. You can run it like this:

    echo "2^32 / 1024" > testcalc
    node calculator.cjs testcalc

or simpler:

    echo "2^32 / 1024" | node calculator.cjs -

This will print out `4194304`.

The `-p` option overrides a parser type specified in the grammar's JSON
`options.type`. If neither is specified, the generator defaults to LALR.

Use `--module-name <NAME>` to choose the generated parser identifier for
CommonJS or `js` output, independently of the output filename. For example:

```sh
jison calculator.jison -m js -o calculator.js --module-name calculatorParser
```

The explicit name takes precedence over the filename-derived name and a JSON
grammar's `options.moduleName`. It must be an ASCII JavaScript identifier valid
in ECMAScript 5, not a reserved word. Choose a name that does not shadow
runtime globals or names used by grammar actions. AMD and ESM output use a fixed `parser` identifier;
the option does not change their exports. Parser-generation options do not
affect `--to-json` output.

The CLI reads the grammar from standard input when the file argument is
omitted or is `-`:

```sh
cat calculator.jison | jison -
jison < calculator.jison
```

When stdin is an interactive terminal, the CLI writes a short notice to stderr
that it is waiting for grammar input.

Here is an example of a full pipe testing the parser generated from `calculator.jison`:

```sh 
cat calculator.jison | jison - -o /tmp/calculator.cjs && echo "2+3" | node /tmp/calculator.cjs -
```

To use the parser from a Node.js script, require the generated module and call `parse()`. See
[examples/use-calculator.cjs](examples/use-calculator.cjs) for a complete example.



### Converting a grammar to JSON

Use `-J` or `--to-json` to parse a grammar and output its JSON representation
instead of generating a parser:

```sh
jison --to-json calculator.jison
jison -J calculator.jison -o calculator.json
jison -J classy.jison classy.jisonlex -o classy.json
cat classy.jison | jison -J - classy.jisonlex
```

Without `-o`, JSON is written to standard output, including when a grammar
file is supplied. An external lexer is stored in the `lex` property and
replaces any embedded lexer. 

- Grammar comments and formatting are not preserved. 
- Existing JSON/JSON5 input is also accepted: `.json` files are detected automatically, while 
- `-j` selects JSON5 input explicitly, including for stdin. 

  ```
  jison -j calculator.json -o calculator.cjs 
  node ./calculator.cjs --string '3+2'
  ```
- `--types` cannot be combined with `--to-json`; 
- parser-generation options such as `-m` and `-p` do not affect the JSON output. See [examples/calculator.json](examples/calculator.json) for the result of translating [calculator.jison](examples/calculator.jison) to JSON. You can generate a parser from that JSON with:
  
  ```
  jison-J calculator.jison -o calculator.json -m es6 -p lr
  ``` 
  Notice that [the generated JSON](examples/calculator.json) does not have a field for the `options`. You can apply them later when creating a parser from the JSON object: 
  ```
  jison calculator.json -m es6 -p lr -o calculator.mjs`
  ```

### Converting a grammar string to a JSON object

To convert a grammar string to a corresponding grammar object, use `parse()` from the separate
[`ebnf-parser`](https://github.com/zaach/ebnf-parser) package:

```javascript
const ebnfParser = require("ebnf-parser");
const grammar = ebnfParser.parse(grammarText);
console.log(JSON.stringify(grammar, null, 2));
```

`parse()` returns a JavaScript object suitable for Jison; `JSON.stringify()`
converts it to JSON text. For an executable grammar string with an embedded
lexer, see [examples/grammar-to-json.cjs](examples/grammar-to-json.cjs).


## Usage from a CommonJS module

You can generate parsers programatically from JavaScript as well. Assuming Jison is in your commonjs environment's load path (see file [/examples/mygenerator.cjs](examples/mygenerator.cjs)):

```javascript
var Jison = require("@ull-esit-pl/jison");

// a grammar in JSON
var grammar = {
    "lex": {
        "rules": [
           ["\\s+", "/* skip whitespace */"],
           ["[a-f0-9]+", "return 'HEX';"]
        ]
    },

    "bnf": {
        "hex_strings" :[ "hex_strings HEX",
                         "HEX" ]
    }
};

// `grammar` can also be a string that uses jison's grammar format
var parser;
try {
    parser = new Jison.Parser(grammar);
} catch (error) {
    console.error(error.message); // "Failed to apply error recovery transformation"
    console.error(error.cause);   // Original Espree, Escodegen or transformation error
    process.exitCode = 1;
}

if (parser) {
    // generate source, ready to be written to disk
    var parserSource = parser.generate();

    // you can also use the parser directly from memory

    // returns true
    parser.parse("adfe34bc e82a");

    // throws lexical error
    parser.parse("adfe34bc zxg");
}
```

If an internal parser-code transformation fails, parser creation or source
generation throws an error identifying the transformation. The original
error is available as `error.cause`; Jison does not silently generate a
parser without the requested transformation.

Generated CommonJS parsers can be run directly with a file, standard input,
or an explicit literal string:

```sh
node parser.cjs input.txt
echo "x" | node parser.cjs -
node parser.cjs --string "x"
```

Direct execution prints the parse result: strings and numbers as text, and
other results through `JSON.stringify(result, null, 2)`. Serialization errors
are reported. Actions in the grammar can also print their own output. An
unreadable file is an error, not a literal input string.

The exported `main(args)` accepts `["parser", "input.txt"]`,
`["parser", "-"]`, or `["parser", "--string", "x"]`. It returns the parse
result without printing it itself. Calling it without an input retains the
existing usage error. Custom `moduleMain` functions retain their own behavior.
These direct-execution features do not apply to generated ESM parsers.

## TypeScript API

The package includes declarations for its CommonJS generator API. They have
been tested with TypeScript 5.0.4 and 7.0.2. Use a package version containing
these declarations; older published versions may not include them.

In a CommonJS TypeScript file (`.cts`), use:

```typescript
import Jison = require("@ull-esit-pl/jison");
```

In an ESM TypeScript file (`.mts`), use the default import:

```typescript
import Jison from "@ull-esit-pl/jison";

const parser = new Jison.Parser<string, { prefix: string }, [suffix: string]>({
    lex: { rules: [["x", "return 'x';"]] },
    bnf: { S: [["x", "return yy.prefix + suffix;"]] },
    parseParams: ["suffix"]
});
parser.yy.prefix = "hello";
const result: string | boolean = parser.parse("x", "!");
```

The package itself remains CommonJS. Node does not expose `Parser` and
`Generator` as named ESM exports; use `Jison.Parser` and `Jison.Generator`
through the default import, even if TypeScript accepts a named import.
The first parser type parameter describes a semantic-action result, the
second describes `yy`, and the third is the tuple of extra `parse` arguments.
These are assertions by the caller: Jison does not infer or check types
inside action strings. By default, `parse` returns `unknown`; even with an
explicit result type, acceptance and `YYABORT` can return booleans. A lexer
can be supplied in the grammar or assigned to `parser.lexer`; an external
lexer only needs the structural interface, not a `jison-lex` instance.
Its optional `options` may contain custom properties; `ranges`, when
present, is a boolean. This also applies to generated parser declarations.
The package declarations cover the API, not generated parser files.

`parser.yy` may be only partially initialized when the parser passes a copy
to the lexer. A custom lexer's `setInput` must accept that partial context.
For a typed `jison-lex` instance, use a partial context as well, for example
`new RegExpLexer<string, Partial<{ prefix: string }>>(lexGrammar)`.
The caller must initialize any properties required by its lexer or actions.
In `parser.yy.parseError`, a `null` token identifies a built-in lexical
error, which has no `expected` or `recoverable` fields. Syntactic errors
provide `expected`, but `recoverable` may be absent.

For a grammar stored in a variable, `satisfies` provides contextual typing
for production and lexer-rule tuples without widening its options:

```typescript
const grammar = {
    lex: { rules: [["x", "return 'x';"]] },
    bnf: { S: [["x", "return $1;"]] }
} satisfies Jison.Grammar;
const generator = new Jison.Generator(grammar);
const source = generator.generate();
```

An unannotated variable can infer these tuples as `string[][]`. If a variable
is instead annotated as `Jison.Grammar`, its options may select LL, which
does not implement `generate()`. Check `"generate" in generator` before
calling it, or pass an explicit LR option such as `{ type: "lalr" }` when
that override is intended.

## Generating an ES module parser

The generated parser can also be an ES module. From the `examples` directory:

```sh
npx jison calculator.jison -m es6 -o calculator.mjs
```

The option `esm` is an alias for `es6`. 
CommonJS is the default option. The `-o` option
explicitly gives the output an `.mjs` extension; otherwise the CLI uses
`.js`. In Node.js, use `.mjs` or a `.js` file in a package configured with
`"type": "module"`.

Create a module alongside `calculator.mjs`:

```javascript
// use-calculator.mjs
import { parser } from './calculator.mjs';

parser.parse('2 + 3'); // The calculator grammar prints 5 and returns 5.
```

Run it with `node use-calculator.mjs`. The generated module exports only
`parser`: its `parse()` method parses input, `parser.Parser` constructs another
parser instance, and `parser.lexer` provides the lexer when the grammar
includes one. It has no default export or CommonJS-style `main` for direct
execution; import it from an application instead.

To generate the same module programmatically from CommonJS, run the following
in the `examples` directory:

```javascript
// generate-calculator.cjs
const fs = require('fs');
const { Parser } = require('../lib/jison');
// With Jison installed: require('@ull-esit-pl/jison')

const grammar = fs.readFileSync('calculator.jison', 'utf8');
const parser = new Parser(grammar);
const source = parser.generateESModule();
// Alternatively: parser.generate({ moduleType: 'es6' }); // or 'esm'

fs.writeFileSync('calculator.mjs', source);
```

The generator package itself remains CommonJS. Grammar `moduleInclude` code
retains its existing scope inside the generated parser; it is not a place for
top-level ESM `import` declarations.

## TypeScript declarations for generated parsers

Use `--types` with `-o` to generate a standalone declaration alongside a
CommonJS or ESM parser:

```sh
npx jison grammar.jison -m esm -o parser.mjs --types
# Produces parser.mjs and parser.d.mts
npx jison grammar.jison -m commonjs -o parser.cjs --types
# Produces parser.cjs and parser.d.cts
```

`.js` produces `.d.ts` and is validated against the nearest `package.json`:
ESM requires `"type": "module"`; CommonJS requires `"type": "commonjs"` or
no `type`. With no package scope, `.js` is treated as CommonJS for this
validation. This also keeps NodeNext's interpretation of the declaration
aligned with the selected format. The filename never selects the format.
The existing grammar option `moduleType`, when present, takes precedence over
the CLI `-m` option. AMD and IIFE output do not support declarations.

Grammar input may come from stdin; `-` allows an external lexer file:

```sh
npx jison - lexer.l -m commonjs -o parser.cjs --types < grammar.jison
```

Without a lexer file, omit `- lexer.l`. Use `--json` for JSON grammar input
on stdin. Output paths and module names are validated before writing. If a
write fails, the command reports the failure and warns that either output may
be incomplete; it does not roll back overwritten files.

For CommonJS output with `--types`, the CLI uses `parser` as the internal
module identifier unless `--module-name` is explicitly supplied. This prevents
filenames such as `exports.cjs` or `Object.cjs` from shadowing runtime
variables. When choosing an explicit name, avoid such collisions. Custom
actions, `moduleInclude`, and `moduleMain` must not depend on the former
filename-derived identifier.

The programmatic API also provides `generateTypes()` on LR generators and
parsers created by the API:

```javascript
const { Generator } = require('@ull-esit-pl/jison');
const generator = new Generator(grammar);
const javascript = generator.generateESModule();
const typescript = generator.generateTypes('esm');
```

Without an argument, `generateTypes()` uses the generator's `moduleType`
option, or CommonJS if none was specified. Pass `commonjs`, `es6`, or `esm`
explicitly when pairing it with a format-specific generation method such as
`generateESModule()`. It returns a string and does not change `generate()`.

Declarations export a generic `Parser` *type*. For example, an ESM consumer
can explicitly assert the types appropriate to its grammar:

```typescript
import { parser, type Parser } from './parser.mjs';

const typed = parser as Parser<string, { prefix: string }, [suffix: string]>;
typed.yy.prefix = 'hello';
const result: string | boolean = typed.parse('x', '!');
```

The default result is `unknown`; acceptance and `YYABORT` may return booleans.
The generic parameters describe the action result, `yy`, and extra `parse`
arguments. They are assertions by the consumer, not inferred or checked from
the grammar. The generated `parser.lexer` may be undefined and accepts a
structural external lexer. ESM exports only `parser` at runtime; CommonJS
exports `parser`, `Parser`, `parse`, and `main`. The default CommonJS `main`
takes an argument array containing the input filename; it is not `parse`.
Custom `moduleMain` and exports added by `moduleInclude` cannot be inferred.

## More Documentation

[Ger Hobbelt](https://github.com/gerhobbelt) has a documentation site for Jison at [https://gerhobbelt.github.io/jison/docs/](https://gerhobbelt.github.io/jison/docs/). Be aware that the documented API  refers to [gerhobbelt's fork of Jison](https://github.com/GerHobbelt/jison), which is not the same as this fork. The documentation is still useful, but some details differ.

See also the [Jison Wiki](https://github.com/zaach/jison/wiki) at https://github.com/zaach/jison/wiki 

## Deviations From Flex Bison

See [Deviations From Flex Bison](https://github.com/zaach/jison/wiki/Deviations-From-Flex-Bison#lex-patterns) for a list of differences between zaach/Jison and the original [Flex](https://ftp.gnu.org/old-gnu/Manuals/flex-2.5.4/html_mono/flex.html)/[Bison](https://www.gnu.org/software/bison/manual/bison.html) tools. Most of the differences also apply to this fork.

## How to contribute

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines.

## Projects using Jison

View them on the zaach/jison [wiki](https://github.com/zaach/jison/wiki/ProjectsUsingJison), or add your own.


## Contributors

See https://github.com/ULL-ESIT-PL/jison/graphs/contributors?all=1 

Special thanks to Jarred Ligatti, Manuel E. Bermúdez 

## See also

* [@ull-esit-pl/jison-lex](https://github.com/ULL-ESIT-PL/jison-lex) - A lexer generator with Lex's API, used by Jison for lexical analysis.
* https://github.com/zaach/ebnf-parser (EBNF grammaar written in Jison)
* https://github.com/zaach/lex-parser (Contains the Zaach lexer used by ebnf-parser)
* https://github.com/ULL-ESIT-PL/test-jison-lex (Contains examples of using @ull-esit-pl/jison-lex with @ull-esit-pl/jison)

## License

> Copyright (c) 2009-2014 Zachary Carter
> 
> This fork is by Casiano Rodriguez Leon (crguezl), 2026
> 
>  Permission is hereby granted, free of
> charge, to any person  obtaining a
> copy of this software and associated
> documentation  files (the "Software"),
> to deal in the Software without 
> restriction, including without
> limitation the rights to use,  copy,
> modify, merge, publish, distribute,
> sublicense, and/or sell  copies of the
> Software, and to permit persons to
> whom the  Software is furnished to do
> so, subject to the following 
> conditions:
> 
>  The above copyright notice and this
> permission notice shall be  included
> in all copies or substantial portions
> of the Software.
> 
>  THE SOFTWARE IS PROVIDED "AS IS",
> WITHOUT WARRANTY OF ANY KIND,  EXPRESS
> OR IMPLIED, INCLUDING BUT NOT LIMITED
> TO THE WARRANTIES  OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND 
> NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT  HOLDERS BE
> LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY,  WHETHER IN AN ACTION OF
> CONTRACT, TORT OR OTHERWISE, ARISING 
> FROM, OUT OF OR IN CONNECTION WITH THE
> SOFTWARE OR THE USE OR  OTHER DEALINGS
> IN THE SOFTWARE.


  [1]: https://www.gnu.org/software/bison/manual/bison.html#Language-and-Grammar

