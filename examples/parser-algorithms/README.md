## llgrammar.js

The current version of Jison can build an LL(1) parse table, 
but it cannot generate an executable LL(1) parser.

See [llgrammar.jison](llgrammar.jison) for an example of a grammar that is LL(1) but not LALR(1):

```
➜  jison git:(master) ✗ node examples/parser-algorithms/llgrammar.js
LL(1) parse table:
{"$accept":{"a":[0]},"S":{"a":[1,2]},"A":{"z":[3]}}
Conflicts: 1
```