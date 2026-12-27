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
You can also use the [execute-parser.cjs](execute-parser.cjs) script to run a generated parser on an input file:

```sh
./execute-parser.cjs precedence-parser.cjs '1+2*3'
```
Which will output:

```
Input file does not exist: /Users/casianorodriguezleon/campus-virtual/2122/learning/jison-learning/zaach-original/jison/examples/1+2*3. Interpreting second argument 1+2*3 as input string
[ 1, '+', [ 2, '*', 3 ] ]
```
Or alternatively;

```sh
./execute-parser.cjs precedence-parser.cjs
```
Which will output:

```
No input file provided. Reading from stdin.. (press CTRL+D to end input)
```
The type

```
1 + 2 * 3
CTRL-D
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
[`use-calculator.mjs`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/use-calculator.mjs). Most parsers return their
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

[`use-calculator.cjs`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/use-calculator.cjs) demonstrates `parse`,
`parser`, `Parser`, `main`, and direct execution. The generated
CommonJS module exposes `parse`, `parser`, `Parser`, and `main`; the
ESM module exposes only `parser`.

The CommonJS `main` function accepts a file name or `-` for standard input:

```sh
echo "2 + 3 * 4" | node calculator.cjs -
```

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
| [`classy.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/classy.jison) | ClassyLang syntax recognizer for classes, methods and expressions. Pair it with [`classy.jisonlex`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/classy.jisonlex), as above; successful recognition returns `true`. |
| [`classy_ast.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/classy_ast.jison) | ClassyLang grammar with semantic actions that return an AST. Use it with `classy.jisonlex` as shown above. |
| [`nv_classy_ast.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/nv_classy_ast.jison) | ClassyLang AST variant demonstrating named semantic values and aliases. Use it with `classy.jisonlex`; it also prints the AST. |
| [`dism.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/dism.jison) | Grammar for a small assembly-like instruction language, including labels and an empty instruction list. It has no lexer; supply one matching its tokens. |
| [`dism_lr0.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/dism_lr0.jison) | Left-recursive, non-empty instruction-list variant of the DISM grammar. It also needs a lexer. |
| [`reduce_conflict.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/reduce_conflict.jison) | Grammar illustrating a reduce/reduce conflict with LALR; LR(1) distinguishes the contexts. It has no lexer and is useful for studying parser generation and conflicts. |
| [`semwhitespace.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/semwhitespace.jison) | Indentation-sensitive statements using `INDENT`/`DEDENT` and a token stack. Pass [`semwhitespace_lex.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/semwhitespace_lex.jison) as the lexer file; the parser prints an AST. [`semwhitespace_valid.src`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/semwhitespace_valid.src) is valid; [`semwhitespace_ex.src`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/semwhitespace_ex.src) has a syntax error; [`semwhitespace_bad_dedent.src`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/semwhitespace_bad_dedent.src) has an inconsistent dedent. |
| [`ansic.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/ansic.jison) | ANSI C syntax grammar. Generate it to study its parser, or supply a compatible C lexer to parse source code. |
| [`jscore.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/jscore.jison) | JavaScript grammar derived from JavaScriptCore. Generate it to study the grammar, or supply a compatible lexer; it is not a standalone JavaScript parser. |
| [`tikiwikiparser.jison`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/tikiwikiparser.jison) | Tiki Wiki markup grammar with an embedded lexer. Its actions depend on an external `parserlib` that must be provided by the surrounding application. |
| [`inherited.y`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/inherited.y) | Declaration grammar demonstrating inherited semantic values with `$0` and `$-1`. Generate it and parse `global integer a,b` to print the inherited class and type. |
| [`json.js`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/json.js) | JavaScript definition of a JSON recognition grammar. Run `node json.js > jsoncheck.cjs`, then call `require('./jsoncheck.cjs').parse(input)`. |
| [`json_ast.js`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/json_ast.js) | JSON grammar with actions that build JavaScript values. Run `node json_ast.js > jsonparse.cjs`, then call `require('./jsonparse.cjs').parse(input)`. |

[`classy_test.src`](https://github.com/ULL-ESIT-PL/jison/blob/master/examples/classy_test.src) is an additional ClassyLang input.
Generated parsers are ordinary files; remove them when they are no longer
needed. See the [main README](../README.md) for the complete CLI and API
documentation.


### Semantic whitespace example

#### Running the example

Compile the grammar [semwhitespace.jison](semwhitespace.jison) with its separated lexer at [semwhitespace_lex.jison](semwhitespace_lex.jison):

```sh
../lib/cli.js semwhitespace.jison semwhitespace_lex.jison -o swparser.cjs
```

Run it on a valid input like [semwhitespace_valid.src](semwhitespace_valid.src) containing nested `if`/`else` statements:

```sh
node execute-parser.cjs swparser.cjs semwhitespace_valid.src
```

The grammar prints the AST and the executor prints the successful parse result:

```text
AST: [["if",["id","a",["plus",["id","b"]]],["stmt_list",["print","outer"],["if",["natlit","123",["minus",["id","b"]]],["stmt_list",["print","nested"]],["stmt_list",["print","alternative"]]]]],["print","done"]]
true
```

The script [`execute-parser.cjs`](execute-parser.cjs) loads the generated parser and the
input file, then calls `parse`.

The input [semwhitespace_ex.src](semwhitespace_ex.src) intentionally has a syntax error: the `else` branch is not indented as a block. The parser reports the unexpected `PRINT` token:

```sh
node execute-parser.cjs swparser.cjs semwhitespace_ex.src
```

It exits with an error and reports the first unexpected indentation:

```text
Parse error on line 5:
...e does not"  else:   print "will error un
---------------------^
Expecting 'INDENT', got 'PRINT'
```

The lexer also rejects a dedent that does not return to a previously seen
indentation level. For example, [semwhitespace_bad_dedent.src](semwhitespace_bad_dedent.src)
dedents from eight spaces to two, although the enclosing block is indented by
four:

```sh
node execute-parser.cjs swparser.cjs semwhitespace_bad_dedent.src
```

It exits with an indentation error from the lexer:

```text
Inconsistent indentation at line 4:2: 2 does not match an outer indentation level
```

#### The way it works

The grammar uses two pseudo-tokens `INDENT` and `DEDENT` to represent indentation changes. The lexer returns them as a stack of tokens, which the parser consumes in reverse order. The grammar uses `%options token-stack` to enable this behavior.

Here is the code of the lexer in file [semwhitespace_lex.jison](semwhitespace_lex.jison):

```js
/* Demonstrates semantic whitespace pseudo-tokens, INDENT/DEDENT. */

id			[a-zA-Z][a-zA-Z0-9]*
spc			[\t \u00a0\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u200b\u2028\u2029\u3000]

%s EXPR

%%
"if"				return 'IF';
"else"				return 'ELSE';
"print"				return 'PRINT';
":"				return 'COLON';
"("				this.begin('EXPR'); return 'LPAREN';
")"				this.popState(); return 'RPAREN';
\"[^\"]*\"|\'[^\']*\'		yytext = yytext.substr(1,yyleng-2); return 'STRING';
"+"				return 'PLUS';
"-"				return 'MINUS';
{id}				return 'ID';
\d+				return 'NATLITERAL';
<<EOF>>				return "ENDOFFILE";
<INITIAL>\s*<<EOF>>		%{
					// remaining DEDENTs implied by EOF, regardless of tabs/spaces
					var tokens = [];
				
					while (0 < _iemitstack[0]) {
						tokens.unshift("DEDENT");
						_iemitstack.shift();
					}
				    
					if (tokens.length) return tokens;
				%}
[\n\r]+{spc}*/([\n\r]|$)	// White lines followed by a white line or EOF. The /! is a negative lookahead operator in jison-lex: [\n\r]+{spc}*/![^\n\r] is equivalent to: [\n\r]+{spc}*/([\n\r]|$)

<INITIAL>[\n\r]{spc}*		%{
					var indentation = yytext.length - yytext.search(/\s/) - 1;
					if (indentation > _iemitstack[0]) {
						_iemitstack.unshift(indentation);
						return 'INDENT';
					}
				
					var tokens = [];
					var levelsToClose = 0;
					while (indentation < _iemitstack[levelsToClose]) {
						levelsToClose++;
					}
					if (indentation !== _iemitstack[levelsToClose]) {
                        // Count lines in yytext to get the line number of the indentation error
                        var lineCount = (yytext.match(/[\n\r]/g) || []).length + yylloc.first_line;
                        var columnCount = yytext.length - yytext.lastIndexOf('\n') - 1;
						throw new Error(`Inconsistent indentation at line ${lineCount}:${columnCount}: ` + indentation +
							' does not match an outer indentation level of '+ _iemitstack[levelsToClose]);
					}
					while (levelsToClose > 0) {
						tokens.unshift("DEDENT");
						_iemitstack.shift();
						levelsToClose--;
					}
					if (tokens.length) return tokens;
				%}
{spc}+				/* ignore all other whitespace */

%%
/* initialize the pseudo-token stack with 0 indents */
const _iemitstack = [0];
```

The lexer starts in the `INITIAL` state. When it reads `(`, `begin('EXPR')`
pushes `EXPR` onto the lexer-state stack; when it reads `)`,
`popState()` removes that state and resumes the previous one. Since `EXPR`
is declared with `%s`, it is inclusive: rules without a state prefix remain
active there too. 

The newline rule `<INITIAL>[\n\r]{spc}*` (where `{spc}` matches tabs, spaces and various Unicode whitespace characters) is explicitly prefixed with `<INITIAL>`,
so indentation changes inside parenthesized expressions do not produce
`INDENT` or `DEDENT` tokens.

The separate `_iemitstack` tracks indentation levels, starting at zero.
After a newline in `INITIAL`, the lexer measures the leading whitespace:
increased indentation pushes a level and returns `INDENT`; decreased
indentation must match a previously seen level. The lexer rejects an
inconsistent dedent; otherwise it pops the closed levels and returns one
`DEDENT` for each.

At end of input, the EOF rule emits any remaining `DEDENT` tokens so the
parser can close all open blocks. 

These tokens work with the grammar's
`%options token-stack` setting, which lets the lexer return multiple pending
tokens as an array.

The grammar uses the `INDENT` and `DEDENT` tokens to recognize nested blocks of statements. 

```ebnf
stmt_block
	: INDENT stmt_list DEDENT
	{ $$ = $stmt_list; }
	;
```

Whe using `%options token-stack`, **the parser consumes the array in reverse order**. 
Look at the function `tokenStackLex` in [jison.js](/lib/jison.js). The function `tokenStackLex` uses `pop()` both to remove the first token and to extract them from the returned array)

```js
function tokenStackLex() {
    var token;  
    token = tstack.pop() || lexer.lex() || EOF; // tstack is the parser object (self)  token stack
    if (typeof token !== 'number') { // Token is a String or an Array. It can be numeric when, for instance, we are the EOF 
        if (token instanceof Array) {
            tstack = token;
            token = tstack.pop();
        }
        token = self.symbols_[token] || token; // Get the numeric internal representation of the token for the tables; self is the parser object
    }
    return token;
}
```

When there are multiple levels to close, `unshift()` leaves the array in reverse order from what is desired. 

````js
    var tokens = [];
    var levelsToClose = 0;
    while (indentation < _iemitstack[levelsToClose]) {
        levelsToClose++;
    }
    if (indentation !== _iemitstack[levelsToClose]) {
        throw new Error('Inconsistent indentation: ' + indentation +
            ' does not match an outer indentation level');
    }
    while (levelsToClose > 0) {
        tokens.unshift("DEDENT");
        _iemitstack.shift();
        levelsToClose--;
    }
    if (tokens.length) return tokens;
```


For example, when closing the inner block first and then the outer block, the array conceptually becomes `[DEDENT_exterior, DEDENT_interior]`; the parser extracts the last element first: `DEDENT_interior`, and then `DEDENT_exterior`.

Although here all tokens are `DEDENT`, the order is not distinguished by their names, but it does matter when combining different tokens.

### Semantic whitespace without parser token-stack

[`semwhitespace_lex_conventional.jison`](semwhitespace_lex_conventional.jison)
is an alternative lexer that returns one token per `lex()` call. It keeps
indentation levels and pending tokens on the lexer instance. Its `setInput`
wrapper resets both for each parse, and its `lex` wrapper delivers pending
`DEDENT` tokens before scanning further. At EOF it queues the remaining
`DEDENT` tokens followed by `ENDOFFILE`.

The existing grammar enables parser-side token stacking, so remove that
directive from a temporary copy when trying the conventional lexer:

```sh
tmpdir=$(mktemp -d)
sed '/^%options token-stack$/d' semwhitespace.jison > "$tmpdir/grammar.jison"
node ../lib/cli.js "$tmpdir/grammar.jison" semwhitespace_lex_conventional.jison -o "$tmpdir/parser.cjs"
node execute-parser.cjs "$tmpdir/parser.cjs" semwhitespace_valid.src
rm "$tmpdir/grammar.jison" "$tmpdir/parser.cjs"
rmdir "$tmpdir"
```

The lexer rejects inconsistent dedents, and the parser validates block
structure just as in the token-stack example.

