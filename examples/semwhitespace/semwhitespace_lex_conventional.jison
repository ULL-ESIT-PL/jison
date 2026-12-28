/* Demonstrates semantic whitespace pseudo-tokens, INDENT/DEDENT. */

id			[a-zA-Z][a-zA-Z0-9]*
spc			[\t \u00a0\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u200b\u2028\u2029\u3000]

%s EXPR

%%
"if"				return 'IF';
"else"				return 'ELSE';
"print"				return 'PRINT';
":"				return 'COLON';
"("				this.begin('EXPR'); return 'LPAREN';
")"				this.popState(); return 'RPAREN';
\"[^\"]*\"|\'[^\']*\'		yytext = yytext.substr(1,yyleng-2); return 'STRING';
"+"				return 'PLUS';
"-"				return 'MINUS';
{id}				return 'ID';
\d+				return 'NATLITERAL';
<<EOF>>				%{
					while (this.indentationLevels.length > 1) {
						this.indentationLevels.shift();
						this.pendingTokens.push("DEDENT");
					}
					this.pendingTokens.push("ENDOFFILE");
					return this.pendingTokens.shift();
				%}
[\n\r]+{spc}*/([\n\r]|$)	/* ignore blank lines */
<INITIAL>[\n\r]{spc}*		%{
					var indentation = yytext.length - yytext.search(/\s/) - 1;
					var levels = this.indentationLevels;
					if (indentation > levels[0]) {
						levels.unshift(indentation);
						return "INDENT";
					}

					var levelsToClose = 0;
					while (indentation < levels[levelsToClose]) {
						levelsToClose++;
					}
					if (indentation !== levels[levelsToClose]) {
						throw new Error("Inconsistent indentation at line " +
							yylloc.last_line + ":" + yylloc.last_column + ": " +
							indentation + " does not match an outer indentation level");
					}
					while (levelsToClose > 0) {
						levels.shift();
						this.pendingTokens.push("DEDENT");
						levelsToClose--;
					}
					if (this.pendingTokens.length) return this.pendingTokens.shift();
				%}
{spc}+				/* ignore all other whitespace */

%%
var originalSetInput = lexer.setInput;
var originalLex = lexer.lex;

lexer.setInput = function (input, yy) {
    this.indentationLevels = [0];
    this.pendingTokens = [];
    return originalSetInput.call(this, input, yy);
};

lexer.lex = function () {
    if (this.pendingTokens.length) return this.pendingTokens.shift();
    return originalLex.call(this);
};
