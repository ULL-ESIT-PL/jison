// Test with LR(1) parser a LR grammar that is not LALR(1)
const Jison = require("../../lib/jison").Jison;
const assert = require("assert");
//exports.Lexer = exports.RegExpLexer = require("@ull-esit-pl/jison-lex");

function main() {
    const grammar = `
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
`;
/*
    var grammar = {
            "comment": "No reduce-reduce conflict in a LR grammar that is not LALR(1) since we are using LR(1) algorithm.",
            "tokens": "z d b c a",
            "start": "S",
            "bnf": {
                "S" :[ "a A c",
                       "a B d",
                       "b A d",
                       "b B c"],
                "A" :[ "z" ],
                "B" :[ "z" ]
            }
        };
*/
        console.log(`----------Input Grammar-----------`);
        console.log(grammar);
        console.log(`--------------LR------------------`);
        var gen = new Jison.Generator(grammar, {type: "lr"});
        assert.equal(gen.conflicts, 0);
        console.log("No reduce-reduce conflict in a LR grammar that is not LALR(1) since we are using LR(1) algorithm.");   
        assert.equal(gen.resolutions.length, 0);
        console.log("No resolutions by precedence in a LR grammar that is not LALR(1) since we are using LR(1) algorithm.");
        console.log(`LR Table:\n${JSON.stringify(gen.table)}`);

        console.log(`-------------LALR-----------------`);
        var lalrGen = new Jison.Generator(grammar, {type: "lalr"});
        console.log(`------------------------------`);
        assert.equal(lalrGen.conflicts, 2);
        console.log("Produces a reduce-reduce conflict when using LALR(1).");  
        console.log(`LALR Table:\n${JSON.stringify(lalrGen.table)}`); 
}

main();