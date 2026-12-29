# The use of `parser.yy`: The C Type Definition as an Example

## The problem

In C, **you cannot know how to parse certain phrases without knowing whether an identifier is a type name (`typedef`) or an ordinary identifier**. The grammar has the production

```
typedef-name → identifier
```
but lexically a *typedef-name* and a variable are indistinguishable, and only the context (the previous declarations) separates them.

The classic example is

```c
T * x;
```

- If `T` is a type, **declare** `x` as a pointer to `T`.
- If `T` is a variable, it is an **expression**: the product `T * x`, whose result is discarded.

How it's resolved: *the lexer hack*:

The parser, while processing declarations, annotates in the symbol table which names are types. The lexer checks this table and returns `TYPEDEF_NAME` or `IDENTIFIER` depending on the case. This breaks the clean separation between phases, as there is feedback from the parser (or semantic) to the lexer.

## The `parser.yy` attribute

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



## References

- [The C Typedef Problem](https://www.cs.utexas.edu/users/mckinley/ut-parsing/typedef.html)
- [A Simple, Possibly Correct LR Parser for C11](https://hal.science/hal-01633123/file/jourdan2017simple.pdf) Jourdan and Pottier. TOPLAS, 2017