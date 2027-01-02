// This example illustrates the use of "->" : There is a short-hand arrow syntax: exp: ... | '(' exp ')' -> $2 | exp '+' exp -> $1 + $3
// and the alias as e[name] to name an attribute
// Compile it with: npx jison arrow-minus.jison minus.l -o arrow-minus.cjs
// or ../../lib/cli.js arrow-minus.jison minus.l -o arrow-minus.cjs
// node ./arrow-minus.cjs --string '3-2-1, 4-3-5'
// or node arrow-minus.cjs input.minus
%left '-'

%%
es: le EOF { return $1; }
;

le: le ',' e  -> $$ = $le.concat($e) 
  | e         -> $$ = [$1]
;

e: 
    e[left] '-' e[right]   { 
        /* illustrates alias usage */ 
        $$ = $left - $right; 
        // This also works for accessing location information 
        // (compare with the Bison manual on Named references and their Actions and Locations section):
        // exp: ... | '(' exp ')' { @$ = @exp; /* instead of @$ = $2 */ }
    }
  | N         { $$ = Number($1); }
;