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
<<EOF>>				return "ENDOFFILE";
<INITIAL>\s*<<EOF>>		%{
					// remaining DEDENTs implied by EOF, regardless of tabs/spaces
					var tokens = [];
				
					while (0 < _iemitstack[0]) {
						tokens.unshift("DEDENT");
						_iemitstack.shift();
					}
				    
					if (tokens.length) return tokens;
				%}
[\n\r]+{spc}*/([\n\r]|$)	// White lines followed by a white line or EOF. The /! is a negative lookahead operator in jison-lex: [\n\r]+{spc}*/![^\n\r] is equivalent to: [\n\r]+{spc}*/([\n\r]|$)

<INITIAL>[\n\r]{spc}*		%{
					var indentation = yytext.length - yytext.search(/\s/) - 1;
					if (indentation > _iemitstack[0]) {
						_iemitstack.unshift(indentation);
						return 'INDENT';
					}
				
					var tokens = [];
					var levelsToClose = 0;
					while (indentation < _iemitstack[levelsToClose]) {
						levelsToClose++;
					}
					if (indentation !== _iemitstack[levelsToClose]) {
                        // Count lines in yytext to get the line number of the indentation error
                        var lineCount = (yytext.match(/[\n\r]/g) || []).length + yylloc.first_line;
                        var columnCount = yytext.length - yytext.lastIndexOf('\n') - 1;
						throw new Error(`Inconsistent indentation at line ${lineCount}:${columnCount}: ` + indentation +
							' does not match an outer indentation level of '+ _iemitstack[levelsToClose]);
					}
					while (levelsToClose > 0) {
						tokens.unshift("DEDENT");
						_iemitstack.shift();
						levelsToClose--;
					}
					if (tokens.length) return tokens;
				%}
{spc}+				/* ignore all other whitespace */

%%
/* initialize the pseudo-token stack with 0 indents */
const _iemitstack = [0];

