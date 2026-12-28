/* 
The following example uses yy so that the lexer can distinguish type names from ordinary identifiers (the classic C lexer hack).

The main function of the parser.yy attribute is to be the shared context between the host program (see use-ctypedef.cjs), 
the lexical analyzer, and the semantic actions, without resorting to global variables.
What you put in parser.yy is visible as yy both in the lexer rules and in the grammar rules. 
It serves a similar role to %param in Bison, and allows you to inject symbol tables, AST constructors, options, etc.
*/
%lex
%%
\s+              /* ignorar */
[0-9]+           return 'NUM'
"type"\b         return 'TYPE'
number\b         return 'number'
[a-zA-Z_]\w*     return yy.types.has(yytext) ? 'TYPENAME' : 'ID'
";"              return ';'
"="              return '='
[-+*/]           return yytext
<<EOF>>          return 'EOF'
/lex

%left '+' '-'
%left '*' '/'
%%
program  : stmts EOF          { return yy.out; } ;
stmts    : stmt | stmts stmt ;
stmt
  : typehead ';'
  | TYPENAME ID ';'           { yy.out.push(`${$2} : ${$1}`); yy.declared.set($2, $1); }
  | ID '=' expr ';'           { yy.isDeclared($1); yy.symbols.set($1, $3); }
  | expr ';'                  { yy.out.push($1); }
  ;
typehead : TYPE ID '=' 'number'            { yy.types.add($2); } ;
expr     : expr '+' expr      { $$ = $1 + $3; }
         | expr '-' expr      { $$ = $1 - $3; }
         | expr '*' expr      { $$ = $1 * $3; }
         | expr '/' expr      { $$ = $1 / $3; }
         | NUM                { $$ = Number($1); }
         | ID                 { $$ = yy.lookup($1); }
         ;