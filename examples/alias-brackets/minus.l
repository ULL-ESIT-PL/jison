%%
\s     /* skip whites */;
[0-9]+        return 'N';
'-'           return '-';
','           return ',';
<<EOF>>       return 'EOF';
%%
lexer.options.ranges = true;