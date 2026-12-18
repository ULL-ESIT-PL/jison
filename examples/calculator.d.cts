export interface Location {
    first_line?: number;
    first_column?: number;
    last_line?: number;
    last_column?: number;
    range?: [number, number];
}

export interface SyntaxErrorHash {
    text: string | undefined;
    token: string | number;
    line: number | undefined;
    loc: Location | undefined;
    expected: string[];
    recoverable?: boolean;
}

export interface LexicalErrorHash {
    text: string;
    token: null;
    line: number;
    loc?: undefined;
    expected?: undefined;
    recoverable?: undefined;
}

export type ParseErrorHash = SyntaxErrorHash | LexicalErrorHash;

export interface StartCondition {
    rules: number[];
    inclusive: boolean;
}

export interface Lexer<Token = unknown, YY extends object = Record<string, unknown>> {
    setInput: (input: string, yy?: Partial<YY>) => unknown;
    lex(): Token | number | false | null | undefined;
    yy?: Partial<YY>;
    EOF?: number;
    rules?: RegExp[];
    conditions?: Record<string, StartCondition>;
    yytext?: string;
    yyleng?: number;
    yylineno?: number;
    yylloc?: Location;
    match?: string;
    matched?: string;
    matches?: RegExpMatchArray;
    offset?: number;
    done?: boolean;
    conditionStack?: string[];
    // The intersection accepts named interfaces; the index signature accepts object literals.
    options?: (object & { ranges?: boolean }) | { ranges?: boolean; [key: string]: unknown };
    showPosition?: (() => string) | null;
    next?(): Token | number | false | undefined;
    input?(): string;
    unput?(text: string): unknown;
    more?(): unknown;
    reject?(): unknown;
    less?(n: number): void;
    pastInput?(): string;
    upcomingInput?(): string;
    begin?(condition: string): void;
    pushState?(condition: string): void;
    popState?(): string | undefined;
    topState?(n?: number): string;
    stateStackSize?(): number;
    parseError?(message: string, hash?: unknown): void;
}

export interface ParserContext {
    parseError?: (message: string, hash: ParseErrorHash) => void;
}

export interface Parser<Result = unknown, YY extends object = Record<string, unknown>,
    Params extends unknown[] = unknown[]> {
    yy: Partial<YY> & ParserContext;
    lexer: Lexer<unknown, YY> | undefined;
    parse(input: string, ...params: Params): Result | boolean;
    parseError(message: string, hash: ParseErrorHash): void;
    trace(...messages: unknown[]): void;
    Parser: new () => Parser<Result, YY, Params>;
}

export declare const parser: Parser;
export declare const Parser: new () => Parser;
export declare function parse(input: string, ...params: unknown[]): unknown;
export declare function main(args: string[]): unknown;
