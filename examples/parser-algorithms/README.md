## llgrammar.js: Support for LL(1) parse tables in JIson

The current version of Jison can build an LL(1) parse table, 
but it cannot generate an executable LL(1) parser.

See [llgrammar.jison](llgrammar.jison) for an example of a grammar that is LL(1) but not LALR(1):

```
➜  jison git:(master) ✗ node examples/parser-algorithms/llgrammar.js
LL(1) parse table:
{"$accept":{"a":[0]},"S":{"a":[1,2]},"A":{"z":[3]}}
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