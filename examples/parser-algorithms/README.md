## llgrammar.js: Support for LL(1) parse tables in Jison

The current version of Jison can build an LL(1) parse table, 
but it cannot generate an executable LL(1) parser.

See [llgrammar.jison](llgrammar.jison) for an example of a grammar that is LL(1) but not LALR(1):

```
➜  jison git:(master) ✗ node examples/parser-algorithms/llgrammar.js
LL(1) parse table:
{
  "$accept":      {"a":[0]},
  "S":            {"a":[1,2]},
  "A":            {"z":[3]}
}
Conflicts: 1
```

You can also have a look at the tests in [tests/parser/tables.js](../../tests/parser/tables.js):

```js
exports["test LL parse table"] = function () {

    var grammar = {
        tokens: [ 'x' ],
        startSymbol: "A",
        bnf: {
            "A" :[ 'x A',
                   ''      ]
        }
    };

    var gen = new Jison.Generator(grammar, {type: "ll"});

    assert.deepEqual(gen.table, {$accept:{x:[0], $end:[0]}, A:{x:[1], $end:[2]}}, "ll table has 2 states");
};

exports["test LL parse table with conflict"] = function () {

    var grammar = {
        tokens: [ 'x' ],
        startSymbol: "L",
        bnf: {
            "L" :[ 'T L T',
                   ''      ],
            "T" :[ "x" ]
        }
    };

    var gen = new Jison.Generator(grammar, {type: "ll"});
    assert.equal(gen.conflicts, 1, "should have 1 conflict");
};
```

## An LR(1) grammar that is not LALR(1)

See [lr-not-lalr-grammar.js](lr-not-lalr-grammar.js) for an example of a grammar that is LR(1) but not LALR(1).
Here is the output of an execution of the script [lr-not-lalr-grammar.js](lr-not-lalr-grammar.js) The output has been edited to explaing the meaning of the table. 
It has three sections: the input grammar, the LR(1) parse table and the LALR(1) parse table.

### The input grammar

```
➜  jison git:(master) ✗ node examples/parser-algorithms/lr-not-lalr-grammar.js
----------Input Grammar-----------

/* Produces a reduce-reduce conflict unless using LR(1). */
%token z d b c a
%start S

%%

S
    : a A c
    | a B d
    | b A d
    | b B c
    ;

A
    : z
    ;

B
    : z
    ;
```

### The LR(1) parse table output

```
--------------LR------------------
No reduce-reduce conflict in a LR grammar that is not LALR(1) since we are using LR(1) algorithm.
No resolutions by precedence in a LR grammar that is not LALR(1) since we are using LR(1) algorithm.
LR Table:
[{"3":1,"4":[1,2],"9":[1,3]},{"1":[3]},{"5":4,"7":5,"10":[1,6]},{"5":7,"7":8,"10":[1,9]},{"6":[1,10]},{"8":[1,11]},{"6":[2,5],"8":[2,6]},{"8":[1,12]},{"6":[1,13]},{"6":[2,6],"8":[2,5]},{"1":[2,1]},{"1":[2,2]},{"1":[2,3]},{"1":[2,4]}]
```

### The LALR(1) parse table output

```
-------------LALR-----------------
Conflict in grammar: multiple actions possible when lookahead token is c in state 6
- reduce by rule: B -> z
- reduce by rule: A -> z
Conflict in grammar: multiple actions possible when lookahead token is d in state 6
- reduce by rule: B -> z
- reduce by rule: A -> z

States with conflicts:
State 6
  A -> z . #lookaheads= c d
  B -> z . #lookaheads= c d
------------------------------
Produces a reduce-reduce conflict when using LALR(1).
LALR Table:
[
  { // state 0: the index of the object in the array corresponds to the state number
    "3":1,     // When in state 0 and the next symbol is S (3) after reducing to S, goto state 1
    "4":[1,2], // When in state 0 and the next symbol is 'a' (4) shift (1) to state 2
    "9":[1,3]  // When in state 0 and the next symbol is 'b' (9) shift (1) to state 3
  },
  { // state 1: the index of the object in the array corresponds to the state number
    "1":[3] // When in state 1 and the next symbol is $end (1) goto state 3 (accept)
  },
  { // state 2: the index of the object in the array corresponds to the state number
    "5":4,
    "7":5,
    "10":[1,6]
  },
  { // state 3
    "5":7,"7":8,"10":[1,6]},
  { // state 4
    "6":[1,9]},
  { // state 5
    "8":[1,10]},
  { // state 6
    "6":[2,5], // When in state 6 and the next symbol is 'c', reduce (2) by rule 5 
    "8":[2,5]  // When in state 6 and the next symbol is 'd', reduce (2) by rule 5
  },
  {"8":[1,11]},
  {"6":[1,12]},
  {"1":[2,1]},
  {"1":[2,2]},
  {"1":[2,3]},
  {"1":[2,4]}
]
```

### The meaning of the table is as follows

- The position of the object in th array corresponds to the state number. 
- The keys of the object are the symbols (terminals and non-terminals) that can be used to transition to another state.
- For this grammar the correspondence between the symbols and their numeric representation is as follows:

  | Symbol | Numeric representation |
  |--------|-----------------------|
  | $end   | 1                     |
  | error  | 2                     |
  | S      | 3                     |
  | a      | 4                     | 
  | A      | 5                     |
  | c      | 6                     |    
  | B      | 7                     |
  | d      | 8                     |
  | b      | 9                     |
  | z      | 10                    |

  See the declarations of the `symbols_` and `terminal_` arrays in the file [lalr-parser.cjs](lalr-parser.cjs#L78-L79) containing the  parser generated by `../../lib/cli.js -p lalr not-lalr.jison -o lalr-parser.cjs`
 
### From the Jison CLI

### Default LALR(1) parser with conflicts:

When compiling the [same grammar not-lalr.jison](not-lalr.jison) from the command line, you can see the conflicts when using the default LALR(1) parser:

```
➜  parser-algorithms git:(master) ✗ ../../lib/cli.js not-lalr.jison                       
Conflict in grammar: multiple actions possible when lookahead token is c in state 6
- reduce by rule: B -> z
- reduce by rule: A -> z
Conflict in grammar: multiple actions possible when lookahead token is d in state 6
- reduce by rule: B -> z
- reduce by rule: A -> z

States with conflicts:
State 6
  A -> z . #lookaheads= c d
  B -> z . #lookaheads= c d
```

### Specifying the parser algorithm with `--parser-type  (`-p`) option

When using the `-p lr` option the CLI generates an LR(1) parser without conflicts:

```
../../lib/cli.js -p lr not-lalr.jison
```
```
$
```

#### Using the `-p slr` option

When using the `-p slr` option the CLI generates an SLR(1) parser with the same conflicts:

```
➜  parser-algorithms git:(master) ✗ ../../lib/cli.js -p slr not-lalr.jison
Conflict in grammar: multiple actions possible when lookahead token is d in state 6
- reduce by rule: B -> z
- reduce by rule: A -> z
Conflict in grammar: multiple actions possible when lookahead token is c in state 6
- reduce by rule: B -> z
- reduce by rule: A -> z

States with conflicts:
State 6
  A -> z .
  B -> z .
```
