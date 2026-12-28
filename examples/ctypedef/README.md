# The use of `parser.yy`: The C Type Definition as an Example

The [ctypedef.jison](./ctypedef.jison) example uses `parser.yy` so that the lexer can distinguish type names from ordinary identifiers. It illustrates using a simplified language the classic C lexer hack: When the parser sees a type definition, it adds the type name to a set of type names in `parser.yy.types`. When the lexer sees an identifier, it checks that set to determine whether to return `TYPENAME` or `ID`. The parser also maintains a symbol table in `parser.yy.symbols` for storing defined symbols and an output array in `parser.yy.out` to store the results of expressions.

The function of the `parser.yy` attribute is to be the shared context between the host program (see [use-ctypedef.cjs](./use-ctypedef.cjs)), the parser, and the lexer. It allows you to share state between the parser and the lexer, and also to share state between the parser and the [host program](./use-ctypedef.cjs), the lexical analyzer, and the semantic actions, without resorting to global variables.
What you put in `parser.yy` is visible as `yy` both in the lexer rules and in the grammar rules. 
It serves a similar role to `%param` in Bison, and allows you to inject symbol tables, AST constructors, options, etc.

Try it out:
```sh
../../lib/cli.js ctypedef.jison -o ctypedef.cjs
node ./use-ctypedef.cjs 'type T=number; T v;  x = 5+T; x + 40;'
```
You should see the output:

```sh
Error: Parse error on line 1:
...number; T v;  x = 5+T; x + 40;
-----------------------^
Expecting 'ID', 'NUM', got 'TYPENAME'
```
Since the lexer sees `T` as a type name.