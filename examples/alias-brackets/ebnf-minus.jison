// This example illustrates the %ebnf directive, which allows you to use
// operators as *, + and ? in your grammar rules. 
// It also illustrates the use of aliases as e[name] to name an attribute.
// Compile it with: npx jison ebnf-minus.jison minus.l -o minus.cjs
// or ../../lib/cli.js ebnf-minus.jison minus.l -o minus.cjs
// node ./minus.cjs --string '3-2-1, 4-3-5' // [0, -4]
// or node minus.cjs input.minus // [ 3, 2, 96, 4 ]

%ebnf
// 
%left '-'

%% 
es: le EOF { return $1; }
;
// not sure it works or has bugs
le: (e ',')* e? { $$ = $1.concat($2) }
;

e: 
    e[left] '-' e[right]   { /* illustrates alias usage */ $$ = $left - $right; }
  | N         { $$ = Number($1); }
;