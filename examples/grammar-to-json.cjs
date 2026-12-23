const ebnfParser = require("ebnf-parser");

const grammarText = String.raw`%lex
%%
\s+          /* skip whitespace */
[a-f0-9]+    return 'HEX';
/lex
%%
hex_strings
    : hex_strings HEX
    | HEX
    ;`;

const grammar = ebnfParser.parse(grammarText);
console.log(JSON.stringify(grammar, null, 2));
