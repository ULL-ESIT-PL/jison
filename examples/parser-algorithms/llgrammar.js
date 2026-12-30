/*
The current version of Jison can build an LL(1) parse table, 
but it cannot generate an executable LL(1) parser.
*/
const Jison = require("../../lib/jison").Jison;
const assert = require("assert");

const grammar = `
%token z d b c a
%start S

%%

S
    : 'a' A 'c'
    | 'a' A 'd'
    ;

A
    : 'z'
    ;
`;

const gen = new Jison.Generator(grammar, { type: "ll" });
console.log(`LL(1) parse table:\n${JSON.stringify(gen.table)}`);
console.log(`Conflicts:\ ${gen.conflicts}`);