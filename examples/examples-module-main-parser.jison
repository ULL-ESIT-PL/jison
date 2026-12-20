%lex
%%
x return 'x';
/lex

%start S

%%

S
    : x
        { return 'parsed:' + $1; }
    ;
