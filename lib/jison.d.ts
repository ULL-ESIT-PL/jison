import RegExpLexer = require("@ull-esit-pl/jison-lex");

declare namespace Jison {
    type Location = Partial<RegExpLexer.Location>;
    type LRType = "lr0" | "slr" | "lalr" | "lr";
    type ParserType = LRType | "ll";
    type ModuleType = "commonjs" | "amd" | "js" | "es6" | "esm";
    type DeclarationModuleType = "commonjs" | "es6" | "esm";

    interface Options {
        type?: ParserType;
        moduleType?: ModuleType;
        moduleName?: string;
        moduleMain?: string | ((args: string[]) => unknown);
        debug?: boolean;
        noDefaultResolve?: boolean;
        onDemandLookahead?: boolean;
        "token-stack"?: boolean;
    }

    type ProductionHandle = string | string[];
    interface Precedence { prec: string; }
    type Production =
        | string
        | [ProductionHandle, string]
        | [ProductionHandle, Precedence]
        | [ProductionHandle, string, Precedence];
    type Rules = Record<string, string | Production[]>;

    interface Grammar {
        bnf?: Rules;
        ebnf?: Rules;
        tokens?: string | string[];
        start?: string;
        startSymbol?: string;
        operators?: string[][];
        lex?: RegExpLexer.Grammar | string;
        parseParams?: string[];
        actionInclude?: string | (() => void);
        moduleInclude?: string;
        options?: Options;
    }

    interface SyntaxErrorHash {
        text: string | undefined;
        token: string | number;
        line: number | undefined;
        loc: Location | undefined;
        expected: string[];
        recoverable?: boolean;
    }

    interface LexicalErrorHash {
        text: string;
        token: null;
        line: number;
        loc?: undefined;
        expected?: undefined;
        recoverable?: undefined;
    }

    type ParseErrorHash = SyntaxErrorHash | LexicalErrorHash;

    interface Lexer<Token = unknown, YY extends object = Record<string, unknown>>
        extends Partial<Pick<RegExpLexer.Lexer<Token, YY>,
            "EOF" | "rules" | "conditions" | "matched" | "matches" | "offset" |
            "done" | "conditionStack" | "next" | "input" | "unput" | "more" |
            "reject" | "less" | "pastInput" | "upcomingInput" | "begin" |
            "pushState" | "popState" | "topState" | "stateStackSize" | "parseError">> {
        setInput: (input: string, yy?: Partial<YY>) => unknown;
        lex(): Token | number | false | null | undefined;
        yy?: Partial<YY>;
        yytext?: string;
        yyleng?: number;
        yylineno?: number;
        yylloc?: Location;
        match?: string;
        // The intersection accepts named interfaces; the index signature accepts object literals.
        options?: (object & { ranges?: boolean }) | { ranges?: boolean; [key: string]: unknown };
        showPosition?: (() => string) | null;
        generateModule?: () => string;
    }

    interface ParserContext {
        parseError?: (message: string, hash: ParseErrorHash) => void;
    }

    interface GeneratedParser<
        Result = unknown,
        YY extends object = Record<string, unknown>,
        Params extends unknown[] = unknown[]
    > {
        yy: Partial<YY> & ParserContext;
        lexer: Lexer<unknown, YY> | undefined;
        parse(input: string, ...params: Params): Result | boolean;
        parseError(message: string, hash: ParseErrorHash): void;
        trace(...messages: unknown[]): void;
        Parser: new () => GeneratedParser<Result, YY, Params>;
    }

    interface Parser<
        Result = unknown,
        YY extends object = Record<string, unknown>,
        Params extends unknown[] = unknown[]
    > extends GeneratedParser<Result, YY, Params> {
        generate(options?: Options): string;
        generateModule(options?: Options): string;
        generateAMDModule(options?: Options): string;
        generateCommonJSModule(options?: Options): string;
        generateESModule(): string;
        generateTypes(moduleType?: DeclarationModuleType): string;
    }

    interface GeneratorBase {
        options: Options;
        conflicts: number;
        terminals: string[];
        symbols_: Record<string, number>;
        terminals_: Record<number, string>;
        yy: Record<string, unknown>;
        nullable(symbol: string | string[]): boolean;
    }

    type LRTable = Array<Record<number, number | number[] | number[][] | undefined>>;
    type LLTable = Record<string, Record<string, number[]>>;

    interface LRGenerator<
        Result = unknown,
        YY extends object = Record<string, unknown>,
        Params extends unknown[] = unknown[]
    > extends GeneratorBase {
        table: LRTable;
        lexer: Lexer<unknown, YY> | undefined;
        createParser(): Parser<Result, YY, Params>;
        generate(options?: Options): string;
        generateModule(options?: Options): string;
        generateAMDModule(options?: Options): string;
        generateCommonJSModule(options?: Options): string;
        generateESModule(): string;
        generateTypes(moduleType?: DeclarationModuleType): string;
    }

    interface LLGenerator extends GeneratorBase {
        table: LLTable;
        createParser(): never;
    }

    interface ParserConstructor {
        <Result = unknown, YY extends object = Record<string, unknown>, Params extends unknown[] = unknown[]>(
            grammar: Grammar | string, options?: Options
        ): Parser<Result, YY, Params>;
        new <Result = unknown, YY extends object = Record<string, unknown>, Params extends unknown[] = unknown[]>(
            grammar: Grammar | string, options?: Options
        ): Parser<Result, YY, Params>;
    }

    interface GeneratorConstructor {
        <Result = unknown, YY extends object = Record<string, unknown>, Params extends unknown[] = unknown[]>(
            grammar: Grammar | string, options: Options & { type: "ll" }
        ): LLGenerator;
        new <Result = unknown, YY extends object = Record<string, unknown>, Params extends unknown[] = unknown[]>(
            grammar: Grammar | string, options: Options & { type: "ll" }
        ): LLGenerator;
        <Result = unknown, YY extends object = Record<string, unknown>, Params extends unknown[] = unknown[]>(
            grammar: Grammar | string, options: Options & { type: LRType }
        ): LRGenerator<Result, YY, Params>;
        new <Result = unknown, YY extends object = Record<string, unknown>, Params extends unknown[] = unknown[]>(
            grammar: Grammar | string, options: Options & { type: LRType }
        ): LRGenerator<Result, YY, Params>;
        <Result = unknown, YY extends object = Record<string, unknown>, Params extends unknown[] = unknown[]>(
            grammar: Grammar & { options: Options & { type: "ll" } }, options?: Options & { type?: undefined }
        ): LLGenerator;
        new <Result = unknown, YY extends object = Record<string, unknown>, Params extends unknown[] = unknown[]>(
            grammar: Grammar & { options: Options & { type: "ll" } }, options?: Options & { type?: undefined }
        ): LLGenerator;
        <Result = unknown, YY extends object = Record<string, unknown>, Params extends unknown[] = unknown[]>(
            grammar: string | (Grammar & { options?: Options & { type?: LRType } }),
            options?: Options & { type?: LRType }
        ): LRGenerator<Result, YY, Params>;
        new <Result = unknown, YY extends object = Record<string, unknown>, Params extends unknown[] = unknown[]>(
            grammar: string | (Grammar & { options?: Options & { type?: LRType } }),
            options?: Options & { type?: LRType }
        ): LRGenerator<Result, YY, Params>;
        <Result = unknown, YY extends object = Record<string, unknown>, Params extends unknown[] = unknown[]>(
            grammar: Grammar | string, options?: Options
        ): LRGenerator<Result, YY, Params> | LLGenerator;
        new <Result = unknown, YY extends object = Record<string, unknown>, Params extends unknown[] = unknown[]>(
            grammar: Grammar | string, options?: Options
        ): LRGenerator<Result, YY, Params> | LLGenerator;
    }

    interface LRGeneratorConstructor {
        new <Result = unknown, YY extends object = Record<string, unknown>, Params extends unknown[] = unknown[]>(
            grammar: Grammar | string, options?: Options
        ): LRGenerator<Result, YY, Params>;
    }

    const Parser: ParserConstructor;
    const Generator: GeneratorConstructor;
    const LR0Generator: LRGeneratorConstructor;
    const SLRGenerator: LRGeneratorConstructor;
    const LALRGenerator: LRGeneratorConstructor;
    const LR1Generator: LRGeneratorConstructor;
    const LLGenerator: new (grammar: Grammar | string, options?: Options) => LLGenerator;
    const version: string;
    function print(...messages: unknown[]): void;
    const Jison: typeof import("./jison");
}

export = Jison;
