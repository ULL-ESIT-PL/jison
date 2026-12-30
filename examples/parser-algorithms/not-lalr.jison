%token z d b c a
%start S

%%

S
    : 'a' A 'c'
    | 'a' B 'd'
    | 'b' A 'd'
    | 'b' B 'c'
    ;

A
    : 'z'
    ;

B
    : 'z'
    ;