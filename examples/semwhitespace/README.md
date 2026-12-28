
### Semantic whitespace example

#### Running the example

Compile the grammar [semwhitespace.jison](semwhitespace.jison) with its separated lexer at [semwhitespace_lex.jison](semwhitespace_lex.jison):

```sh
../../lib/cli.js semwhitespace.jison semwhitespace_lex.jison -o swparser.cjs
```

Run it on a valid input like [semwhitespace_valid.src](semwhitespace_valid.src) containing nested `if`/`else` statements:

```sh
node swparser.cjs semwhitespace_valid.src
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
node swparser.cjs semwhitespace_ex.src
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

```js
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
is an alternative lexer that returns one token per `lex()` call. 
The lexer rejects inconsistent dedents, and the parser validates block
structure just as in the token-stack example.

It keeps indentation levels and pending tokens on the lexer instance. Its `setInput`
wrapper resets both for each parse, and its `lex` wrapper delivers pending
`DEDENT` tokens before scanning further. At EOF it queues the remaining
`DEDENT` tokens followed by `ENDOFFILE`.

The existing grammar enables parser-side token stacking, so remove that
directive from a temporary copy when trying the conventional lexer:

First create a temporary directory, 
```sh
tmpdir=$(mktemp -d)
```
then remove the `%options token-stack` line from the grammar 
```sh
sed '/^%options token-stack$/d' semwhitespace.jison > "$tmpdir/grammar.jison"
```
and compile it with the conventional lexer:
```sh
node ../lib/cli.js "$tmpdir/grammar.jison" semwhitespace_lex_conventional.jison -o "$tmpdir/parser.cjs"
```
Execute the parser on a valid input:

```sh
node "$tmpdir/parser.cjs" semwhitespace_valid.src
```
Clean up the temporary directory:
```sh
rm "$tmpdir/grammar.jison" "$tmpdir/parser.cjs"
rmdir "$tmpdir"
```
