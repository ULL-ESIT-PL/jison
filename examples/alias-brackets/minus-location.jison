// This example illustrates the use of positional aliases as e1 and e2 to name attributes
// It also shows how to use of @e to access the location information of a symbol in the grammar rule
// Compile it with: npx jison minus-location.jison minus.l -o minus-location.cjs
// or ../../lib/cli.js minus-location.jison minus.l -o minus.cjs
// node minus.cjs input.minus   
// or cat input.minus| node minus.cjs -
%left '-'
%%
es: le EOF { return $1; }
;

le: le ',' e  { $$ = $le.concat([[$e, @e]]); }
  | e         { $$ = [[$1, @e]]; }
;

e: 
    e '-' e      { $$ = $e1 - $e2; }
  | N            { $$ = Number($N); }
;

