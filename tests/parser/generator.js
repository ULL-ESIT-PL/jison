var Jison = require("../setup").Jison,
    Lexer = require("../setup").Lexer,
    assert = require("assert");

var fs = require('fs');
var os = require('os');
var path = require('path');
var execFileSync = require('child_process').execFileSync;
var spawnSync = require('child_process').spawnSync;
var vm = require('vm');

function runESModuleTest(source, script, args) {
    var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jison-esm-'));
    var file = path.join(dir, 'parser.mjs');
    try {
        fs.writeFileSync(file, source);
        execFileSync(process.execPath, ['--input-type=module', '-e', script, file].concat(args || []));
    } finally {
        if (fs.existsSync(file)) fs.unlinkSync(file);
        fs.rmdirSync(dir);
    }
}

exports["test amd module generator"] = function() {
    var lexData = {
        rules: [
           ["x", "return 'x';"],
           ["y", "return 'y';"]
        ]
    };
    var grammar = {
        tokens: "x y",
        startSymbol: "A",
        bnf: {
            "A" :[ 'A x',
                   'A y',
                   ''      ]
        }
    };

    var input = "xyxxxy";
    var gen = new Jison.Generator(grammar);
    gen.lexer = new Lexer(lexData);

    var parserSource = gen.generateAMDModule();
    var parser = null,
        define = function(callback){
            // temporary AMD-style define function, for testing.
            parser = callback();
        };
    eval(parserSource);

    assert.ok(parser.parse(input));
};

exports["test commonjs module generator"] = function () {
    var lexData = {
        rules: [
           ["x", "return 'x';"],
           ["y", "return 'y';"]
        ]
    };
    var grammar = {
        tokens: "x y",
        startSymbol: "A",
        bnf: {
            "A" :[ 'A x',
                   'A y',
                   ''      ]
        }
    };

    var input = "xyxxxy";
    var gen = new Jison.Generator(grammar);
    gen.lexer = new Lexer(lexData);

    var parserSource = gen.generateCommonJSModule();
    var exports = {};
    eval(parserSource);

    assert.ok(exports.parse(input));
};

exports["test module generator"] = function () {
    var lexData = {
        rules: [
           ["x", "return 'x';"],
           ["y", "return 'y';"]
        ]
    };
    var grammar = {
        tokens: "x y",
        startSymbol: "A",
        bnf: {
            "A" :[ 'A x',
                   'A y',
                   ''      ]
        }
    };

    var input = "xyxxxy";
    var gen = new Jison.Generator(grammar);
    gen.lexer = new Lexer(lexData);

    var parserSource = gen.generateModule();
    eval(parserSource);

    assert.ok(parser.parse(input));
};

exports["test generated parser token stack and error recovery transformations"] = function () {
    [false, true].forEach(function (recovery) {
        [false, true].forEach(function (tokenStack) {
            var grammar = {
                options: { 'token-stack': tokenStack },
                lex: {
                    rules: [
                        ["a", tokenStack ? "return ['b', 'a'];" : "return 'a';"],
                        ["b", "return 'b';"],
                        ["c", "return 'c';"],
                        [".", "return 'INVALID';"]
                    ]
                },
                bnf: {
                    "S": recovery
                        ? [["a b c", "return 'ok';"], ["a error c", "return 'recovered';"]]
                        : [["a b c", "return 'ok';"]]
                }
            };
            var source = new Jison.Generator(grammar).generateCommonJSModule();
            var output = {};
            vm.runInNewContext(source, { exports: output, require: require });

            assert.equal(/function\s+locateNearestErrorRecoveryRule\s*\(/.test(source), recovery,
                "recovery code should only be included when needed");
            assert.equal(output.parse(tokenStack ? 'ac' : 'abc'), 'ok');
            if (recovery) {
                assert.equal(output.parse(tokenStack ? 'axc' : 'abxc'), 'recovered');
            } else {
                assert.throws(function () {
                    output.parse(tokenStack ? 'axc' : 'abxc');
                }, /Parse error/);
            }
        });
    });
};

exports["test transformation failures are reported"] = function () {
    var espree = require('espree');
    var escodegen = require('escodegen');
    var JSONSelect = require('JSONSelect');
    var match = JSONSelect.match;
    var failure = new Error('simulated transformation failure');

    [
        { name: 'error recovery', grammar: { bnf: { "S": ["x"] } } },
        { name: 'token stack', grammar: { bnf: { "S": ["x", "error"] }, options: { 'token-stack': true } } }
    ].forEach(function (transformation) {
        [
            { object: espree, method: 'parse', replacement: function () { throw failure; }, cause: failure },
            { object: escodegen, method: 'generate', replacement: function () { throw failure; }, cause: failure },
            { object: JSONSelect, method: 'match', replacement: function () { return []; } },
            {
                object: JSONSelect,
                method: 'match',
                replacement: function () {
                    var labeled = match.apply(JSONSelect, arguments);
                    if (transformation.name === 'token stack') {
                        labeled[0].body.type = 'ExpressionStatement';
                    } else {
                        var properties = labeled[0].body.consequent.body[3].consequent.body[4].expression.arguments[1].properties;
                        properties[properties.length - 1].key.name = 'unexpected';
                    }
                    return labeled;
                },
                causeMessage: transformation.name === 'token stack' ? 'variable declaration' : 'recoverable'
            }
        ].forEach(function (fault) {
            var generator = new Jison.Generator(transformation.grammar);
            var original = fault.object[fault.method];
            try {
                fault.object[fault.method] = fault.replacement;
                [function () { generator.generate(); }, function () { generator.createParser(); }].forEach(function (generate) {
                    assert.throws(generate, function (error) {
                        assert.ok(error.message.indexOf(transformation.name) !== -1, error.message);
                        assert.ok(error.cause instanceof Error);
                        if (fault.cause) assert.strictEqual(error.cause, fault.cause);
                        if (fault.causeMessage) assert.ok(error.cause.message.indexOf(fault.causeMessage) !== -1);
                        return true;
                    });
                });
            } finally {
                fault.object[fault.method] = original;
            }
        });
    });
};

exports["test parser AST compatibility with espree and escodegen"] = function () {
    var espree = require('espree');
    var escodegen = require('escodegen');
    var JSONSelect = require('JSONSelect');
    var parser = new Jison.Generator({ bnf: { "S": ["x", "error"] } }).createParser();
    var options = { ecmaVersion: 5, sourceType: 'script' };
    var ast = espree.parse(String(parser.parse), options);

    function findLabel(tree, name) {
        return JSONSelect.match(':has(:root > .label > .name:val("' + name + '"))', tree);
    }

    var tokenStack = findLabel(ast, '_token_stack');
    var errorHandler = findLabel(ast, '_handle_error');
    assert.equal(tokenStack.length, 1);
    assert.equal(tokenStack[0].body.type, 'VariableDeclaration');
    assert.equal(tokenStack[0].body.declarations[0].id.name, 'lex');
    assert.equal(errorHandler.length, 1);
    var body = errorHandler[0].body.consequent.body;
    var reduced = body[3].consequent.body;
    var properties = reduced[4].expression.arguments[1].properties;
    assert.equal(body[1].type, 'VariableDeclaration');
    assert.equal(properties[properties.length - 1].key.name, 'recoverable');

    var roundTrip = espree.parse(escodegen.generate(ast), options);
    assert.equal(findLabel(roundTrip, '_token_stack').length, 1);
    assert.equal(findLabel(roundTrip, '_handle_error').length, 1);
};

exports["test ES module generator"] = function () {
    var grammar = fs.readFileSync(path.resolve(__dirname, '../../examples/precedence.jison'), 'utf8');
    var gen = new Jison.Generator(grammar);
    var parser = new Jison.Parser(grammar);
    var script = [
        "import assert from 'node:assert/strict';",
        "import { pathToFileURL } from 'node:url';",
        "const module = await import(pathToFileURL(process.argv[1]));",
        "assert.deepEqual(Object.keys(module), ['parser']);",
        "const parser = module.parser;",
        "assert.deepEqual(parser.parse('1 + 2 * 3 + 4'), [[1, '+', [2, '*', 3]], '+', 4]);",
        "assert.deepEqual(parser.parse('1 * 2 + 3'), [[1, '*', 2], '+', 3]);",
        "assert.throws(() => parser.parse('1 + * 2'));",
        "const another = new parser.Parser();",
        "assert.notEqual(another.yy, parser.yy);",
        "assert.deepEqual(another.parse('6 * 7'), [6, '*', 7]);"
    ].join('\n');

    [
        gen.generateESModule(),
        gen.generate({moduleType: 'es6', moduleName: 'customName'}),
        gen.generate({moduleType: 'esm'}),
        parser.generateESModule(),
        parser.generate({moduleType: 'esm'})
    ].forEach(function (source) {
        runESModuleTest(source, script);
    });
};

exports["test parser type declaration generation"] = function () {
    var grammar = { bnf: { S: ["x"] }, options: { moduleType: "esm" } };
    var generator = new Jison.Generator(grammar);
    var parser = generator.createParser();
    [generator, parser].forEach(function (value) {
        assert.ok(value.generateTypes().includes("export declare const parser: Parser;"));
        assert.ok(!value.generateTypes().includes("export declare function main"));
        assert.ok(value.generateTypes("commonjs").includes("export declare function main"));
        assert.ok(!value.generateTypes("es6").includes("export declare function main"));
        assert.throws(function () { value.generateTypes("amd"); }, /commonjs, es6, or esm/);
        assert.throws(function () { value.generateTypes("js"); }, /commonjs, es6, or esm/);
    });
    assert.ok(new Jison.Generator({ bnf: { S: ["x"] } }).generateTypes()
        .includes("export declare function main"));
    var externalLexer = { setInput: function () {}, lex: function () {} };
    generator.lexer = externalLexer;
    parser.generateTypes();
    assert.strictEqual(generator.lexer, externalLexer);
    var amd = new Jison.Generator({ bnf: { S: ["x"] }, options: { moduleType: "amd" } });
    assert.throws(function () { amd.generateTypes(); }, /commonjs, es6, or esm/);
    assert.ok(amd.generateTypes("commonjs").includes("export declare function main"));
};

exports["test CLI grammar to JSON conversion"] = function () {
    var cli = path.resolve(__dirname, '../../lib/cli.js');
    var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jison-cli-json-'));
    var grammarText = "%lex\n%%\n\\s+ /* skip whitespace */\n[x] return 'x';\n/lex\n%%\nS : x ;\n";
    var grammarFile = path.join(dir, 'grammar.jison');
    var lexicalFile = path.join(dir, 'lexer.l');
    var outputFile = path.join(dir, 'grammar.json');

    function run(args, input) {
        var result = spawnSync(process.execPath, [cli].concat(args), {
            cwd: dir, input: input, encoding: 'utf8'
        });
        if (result.error) throw result.error;
        return result;
    }

    function succeeds(args, input) {
        var result = run(args, input);
        assert.strictEqual(result.status, 0, result.stderr);
        return result;
    }

    try {
        fs.writeFileSync(grammarFile, grammarText);
        fs.writeFileSync(lexicalFile, "%%\n[y] return 'x';\n");
        var expected = {
            lex: { rules: [["\\s+", "/* skip whitespace */"], ["[x]", "return 'x';"]] },
            bnf: { S: ["x"] }
        };
        var converted = succeeds(['--to-json', grammarFile]);
        assert.deepStrictEqual(JSON.parse(converted.stdout), expected);
        assert.strictEqual(new Jison.Parser(JSON.parse(converted.stdout)).parse('x'), true);
        assert.ok(!fs.existsSync(path.join(dir, 'grammar.js')));

        var output = succeeds(['-J', grammarFile, lexicalFile, '-o', outputFile]);
        assert.strictEqual(output.stdout, '');
        var external = JSON.parse(fs.readFileSync(outputFile, 'utf8'));
        assert.deepStrictEqual(external.lex.rules, [["[y]", "return 'x';"]]);
        assert.deepStrictEqual(external.bnf, expected.bnf);
        assert.strictEqual(new Jison.Parser(external).parse('y'), true);
        assert.deepStrictEqual(JSON.parse(succeeds(['-J', '-', lexicalFile], grammarText).stdout), external);
        assert.deepStrictEqual(JSON.parse(succeeds(['--to-json'], grammarText).stdout), expected);
        assert.deepStrictEqual(JSON.parse(succeeds(['-J', outputFile]).stdout), external);
        assert.deepStrictEqual(JSON.parse(succeeds(['-J', '-j'], JSON.stringify(expected)).stdout), expected);
        assert.strictEqual(succeeds(['-J', '-', lexicalFile, '-o', outputFile], grammarText).stdout, '');
        assert.deepStrictEqual(JSON.parse(fs.readFileSync(outputFile, 'utf8')), external);
        require('../../lib/cli').main({ file: grammarFile, toJson: true, outfile: outputFile });
        assert.deepStrictEqual(JSON.parse(fs.readFileSync(outputFile, 'utf8')), expected);

        fs.writeFileSync(outputFile, 'unchanged');
        var conflict = run(['-J', grammarFile, '-o', outputFile, '--types']);
        assert.notStrictEqual(conflict.status, 0);
        assert.match(conflict.stderr, /--to-json cannot be combined with --types/);
        assert.strictEqual(fs.readFileSync(outputFile, 'utf8'), 'unchanged');
        var invalid = run(['-J', '-o', outputFile], 'not a grammar');
        assert.notStrictEqual(invalid.status, 0);
        assert.match(invalid.stderr, /Could not parse jison grammar/);
        assert.strictEqual(fs.readFileSync(outputFile, 'utf8'), 'unchanged');
        fs.writeFileSync(lexicalFile, 'not a lexer');
        var invalidLexer = run(['-J', grammarFile, lexicalFile, '-o', outputFile]);
        assert.notStrictEqual(invalidLexer.status, 0);
        assert.match(invalidLexer.stderr, /Could not parse lex grammar/);
        assert.strictEqual(fs.readFileSync(outputFile, 'utf8'), 'unchanged');
        fs.writeFileSync(lexicalFile, '');
        var emptyLexer = run(['-J', '-', lexicalFile, '-o', outputFile], grammarText);
        assert.notStrictEqual(emptyLexer.status, 0);
        assert.match(emptyLexer.stderr, /Could not parse lex grammar/);
        assert.strictEqual(fs.readFileSync(outputFile, 'utf8'), 'unchanged');
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
};

exports["test semantic whitespace example"] = function () {
    var root = path.resolve(__dirname, '../..');
    var examples = path.join(root, 'examples', 'semwhitespace');
    var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jison-whitespace-'));
    var output = path.join(dir, 'parser.cjs');
    try {
        var build = spawnSync(process.execPath, [
            path.join(root, 'lib/cli.js'),
            path.join(examples, 'semwhitespace.jison'),
            path.join(examples, 'semwhitespace_lex.jison'),
            '-o', output
        ], { encoding: 'utf8' });
        assert.strictEqual(build.status, 0, build.stderr);
        var parse = spawnSync(process.execPath, [
            '-e',
            "var fs = require('fs'); console.log(require(process.argv[1]).parse(fs.readFileSync(process.argv[2], 'utf8')));",
            output,
            path.join(examples, 'semwhitespace_valid.src')
        ], { encoding: 'utf8' });
        assert.strictEqual(parse.status, 0, parse.stderr);
        assert.ok(parse.stdout.includes('["print","alternative"]'));
        assert.ok(parse.stdout.endsWith('true\n'));
        var invalidDedent = spawnSync(process.execPath, [
            '-e',
            "var fs = require('fs'); require(process.argv[1]).parse(fs.readFileSync(process.argv[2], 'utf8'));",
            output,
            path.join(examples, 'semwhitespace_bad_dedent.src')
        ], { encoding: 'utf8' });
        assert.notStrictEqual(invalidDedent.status, 0);
        assert.match(invalidDedent.stderr, /Inconsistent indentation.*: 2 does not match an outer indentation level/);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
};

exports["test conventional semantic whitespace lexer"] = function () {
    var root = path.resolve(__dirname, '../..');
    var examples = path.join(root, 'examples', 'semwhitespace');
    var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jison-whitespace-conventional-'));
    var grammar = path.join(dir, 'grammar.jison');
    var script = [
        "const assert = require('node:assert/strict');",
        "const fs = require('node:fs');",
        "const parser = require(process.argv[1]).parser;",
        "const valid = fs.readFileSync(process.argv[2], 'utf8');",
        "const bad = fs.readFileSync(process.argv[3], 'utf8');",
        "console.log = console.error = function () {};",
        "assert.equal(parser.parse(valid), true);",
        "assert.equal(parser.parse('if (a):\\n    if (b):\\n        print \"nested\"\\nprint \"done\"'), true);",
        "assert.equal(parser.parse('if (a):\\n    if (b):\\n        print \"nested\"'), true);",
        "assert.throws(() => parser.parse(bad), /Inconsistent indentation/);",
        "assert.equal(parser.parse(valid), true);",
        "assert.throws(() => parser.parse('if (a):\\n    unexpected'));",
        "assert.equal(parser.parse(valid), true);"
    ].join('\n');

    try {
        var source = fs.readFileSync(path.join(examples, 'semwhitespace.jison'), 'utf8');
        assert.match(source, /^%options token-stack$/m);
        fs.writeFileSync(grammar, source.replace(/^%options token-stack\s*$/m, ''));
        var output = path.join(dir, 'parser.cjs');
        var build = spawnSync(process.execPath, [
            path.join(root, 'lib/cli.js'), grammar,
            path.join(examples, 'semwhitespace_lex_conventional.jison'), '-o', output
        ], { encoding: 'utf8' });
        if (build.error) throw build.error;
        assert.strictEqual(build.status, 0, build.stderr);
        assert.ok(!fs.readFileSync(output, 'utf8').includes('tstack.pop()'));
        var parse = spawnSync(process.execPath, [
            '-e', script, output, path.join(examples, 'semwhitespace_valid.src'),
            path.join(examples, 'semwhitespace_bad_dedent.src')
        ], { encoding: 'utf8' });
        if (parse.error) throw parse.error;
        assert.strictEqual(parse.status, 0, parse.stderr);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
};

exports["test CLI parser type precedence"] = function () {
    var cli = path.resolve(__dirname, '../../lib/cli.js');
    var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jison-cli-parser-type-'));
    var rules = { S: ["A y"], A: ["x A", ""] };
    var originalPrint = Jison.print;

    function generate(name, grammarType, args) {
        var grammar = { bnf: rules };
        if (grammarType) grammar.options = { type: grammarType };
        var output = path.join(dir, name + '.cjs');
        var result = spawnSync(process.execPath, [cli, '--json', '-o', output].concat(args || []), {
            cwd: dir, input: JSON.stringify(grammar), encoding: 'utf8'
        });
        if (result.error) throw result.error;
        assert.strictEqual(result.status, 0, result.stderr);
        return require(output).parser.table;
    }

    try {
        Jison.print = function () {};
        var lr0 = new Jison.Generator({ bnf: rules }, { type: 'lr0' }).table;
        var lalr = new Jison.Generator({ bnf: rules }, { type: 'lalr' }).table;
        assert.notDeepStrictEqual(lr0, lalr);
        assert.deepStrictEqual(generate('defaultParser'), lalr);
        assert.deepStrictEqual(generate('grammar', 'lr0'), lr0);
        assert.deepStrictEqual(generate('short', 'lalr', ['-p', 'lr0']), lr0);
        assert.deepStrictEqual(generate('long', 'lr0', ['--parser-type', 'lalr']), lalr);
    } finally {
        Jison.print = originalPrint;
        fs.rmSync(dir, { recursive: true, force: true });
    }
};

exports["test CLI module name"] = function () {
    var cli = path.resolve(__dirname, '../../lib/cli.js');
    var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jison-cli-module-name-'));
    var grammar = JSON.stringify({
        options: { moduleName: 'grammarName' },
        lex: { rules: [["x", "return 'x';"]] },
        bnf: { S: [["x", "return 'ok';"]] }
    });
    var grammarFile = path.join(dir, 'grammar.json');
    var output = path.join(dir, 'output-file.cjs');

    function run(args, input) {
        var result = spawnSync(process.execPath, [cli].concat(args), {
            cwd: dir, input: input, encoding: 'utf8'
        });
        if (result.error) throw result.error;
        return result;
    }

    function succeeds(args, input) {
        var result = run(args, input);
        assert.strictEqual(result.status, 0, result.stderr);
        return result;
    }

    try {
        fs.writeFileSync(grammarFile, grammar);
        assert.match(succeeds(['--help']).stdout, /--module-name <NAME>/);
        succeeds([grammarFile, '-o', output, '--module-name', 'customParser']);
        assert.match(fs.readFileSync(output, 'utf8'), /var customParser =/);
        assert.strictEqual(require(output).parse('x'), 'ok');

        var js = succeeds(['--json', '-m', 'js', '--module-name', 'browserParser'], grammar);
        assert.match(js.stdout, /var browserParser =/);
        assert.strictEqual(vm.runInNewContext(js.stdout + "\nbrowserParser.parse('x');"), 'ok');
        var fromGrammar = succeeds(['--json'], grammar);
        assert.match(fromGrammar.stdout, /var grammarName =/);
        var defaultName = succeeds(['--json', '-o', 'default-name.cjs'], grammar);
        assert.strictEqual(defaultName.stdout, '');
        assert.match(fs.readFileSync(path.join(dir, 'default-name.cjs'), 'utf8'), /var defaultName =/);

        succeeds([grammarFile, '-o', 'typed.cjs', '--types', '--module-name', 'typedParser']);
        var typedPath = path.join(dir, 'typed.cjs');
        assert.match(fs.readFileSync(typedPath, 'utf8'), /var typedParser =/);
        assert.strictEqual(require(typedPath).parse('x'), 'ok');
        assert.ok(fs.existsSync(path.join(dir, 'typed.d.cts')));
        var esm = succeeds(['--json', '-m', 'esm', '--module-name', 'customParser'], grammar);
        assert.match(esm.stdout, /var parser =/);
        assert.match(esm.stdout, /export \{ parser \}/);
        var amd = succeeds(['--json', '-m', 'amd', '--module-name', 'customParser'], grammar);
        assert.match(amd.stdout, /var parser =/);
        var json = succeeds(['--json', '--to-json', '--module-name', 'customParser'], grammar);
        assert.deepStrictEqual(JSON.parse(json.stdout), JSON.parse(grammar));

        ['class', 'invalid-name', '123', ''].forEach(function (name) {
            var invalid = run([grammarFile, '-o', 'invalid.cjs', '--module-name=' + name]);
            assert.notStrictEqual(invalid.status, 0);
            assert.match(invalid.stderr, /Invalid module name for --module-name/);
            assert.ok(!fs.existsSync(path.join(dir, 'invalid.cjs')));
        });
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
};

exports["test generated CommonJS main"] = function () {
    var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jison-main-'));
    var grammar = {
        lex: { rules: [["[a-z]+", "return 'WORD';"]] },
        bnf: { S: [["WORD", "return {word: $1};"], ["", "return 'empty';"]] }
    };
    var inputFile = path.join(dir, 'input.txt');
    var output = path.join(dir, 'parser.cjs');

    function run(args, input) {
        var result = spawnSync(process.execPath, [output].concat(args), {
            cwd: dir, input: input, encoding: 'utf8'
        });
        if (result.error) throw result.error;
        return result;
    }

    try {
        fs.writeFileSync(inputFile, 'hello');
        fs.writeFileSync(output, new Jison.Generator(grammar).generateCommonJSModule());
        var expected = '{\n  "word": "hello"\n}\n';
        [
            run([inputFile]),
            run(['-'], 'hello'),
            run(['--string', 'hello'])
        ].forEach(function (result) {
            assert.strictEqual(result.status, 0, result.stderr);
            assert.strictEqual(result.stdout, expected);
        });
        var empty = run(['--string', '']);
        assert.strictEqual(empty.status, 0, empty.stderr);
        assert.strictEqual(empty.stdout, 'empty\n');

        var generated = require(output);
        assert.deepStrictEqual(generated.main(['parser', '--string', 'hello']), { word: 'hello' });
        assert.strictEqual(generated.main(['parser', '--string', '']), 'empty');
        var programmatic = execFileSync(process.execPath, [
            '-e',
            "process.stdout.write(JSON.stringify(require(process.argv[1]).main(['parser', '--string', 'hello'])));",
            output
        ], { encoding: 'utf8' });
        assert.strictEqual(programmatic, '{"word":"hello"}');

        var missingString = run(['--string']);
        assert.notStrictEqual(missingString.status, 0);
        assert.match(missingString.stdout, /Usage:/);
        var missingFile = run(['missing-file']);
        assert.notStrictEqual(missingFile.status, 0);
        assert.match(missingFile.stderr, /ENOENT/);
        var invalid = run(['--string', '!']);
        assert.notStrictEqual(invalid.status, 0);
        assert.match(invalid.stderr, /Lexical error/);

        ['console', 'JSON', 'globalThis', 'result'].forEach(function (name) {
            fs.writeFileSync(output, new Jison.Generator(grammar)
                .generateCommonJSModule({ moduleName: name }));
            var result = run(['--string', 'hello']);
            assert.strictEqual(result.status, 0, name + ': ' + result.stderr);
            assert.strictEqual(result.stdout, expected);
        });

        fs.writeFileSync(output, new Jison.Generator(grammar).generateCommonJSModule({
            moduleMain: "function () { return 'custom'; }"
        }));
        var custom = run([]);
        assert.strictEqual(custom.status, 0, custom.stderr);
        assert.strictEqual(custom.stdout, '');
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
};

exports["test CLI parser type declarations"] = function () {
    var cli = path.resolve(__dirname, '../../lib/cli.js');
    var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jison-cli-types-'));
    var grammar = JSON.stringify({
        lex: { rules: [["x", "return 'x';"]] },
        bnf: { S: [["x", "return 'ok';"]] }
    });
    var grammarFile = path.join(dir, 'grammar.json');
    var lexicalFile = path.join(dir, 'lexer.l');
    var esmDir = path.join(dir, 'esm');

    function run(args, input) {
        var result = spawnSync(process.execPath, [cli].concat(args), {
            cwd: dir, input: input, encoding: 'utf8'
        });
        if (result.error) throw result.error;
        return result;
    }

    function succeeds(args, input) {
        var result = run(args, input);
        assert.strictEqual(result.status, 0, result.stderr);
        return result;
    }

    function fails(args, message, input) {
        var result = run(args, input);
        assert.notStrictEqual(result.status, 0, result.stdout);
        assert.match(result.stderr, message);
    }

    try {
        fs.writeFileSync(grammarFile, grammar);
        fs.writeFileSync(lexicalFile, "%%\nx return 'x';\n");
        fs.mkdirSync(esmDir);
        fs.writeFileSync(path.join(esmDir, 'package.json'), '{"type":"module"}');
        fs.mkdirSync(path.join(esmDir, 'nested'));
        [
            ['common.cjs', 'commonjs', 'common.d.cts'],
            ['module.mjs', 'esm', 'module.d.mts'],
            ['common.js', 'commonjs', 'common.d.ts'],
            ['esm/nested/module.js', 'es6', 'esm/nested/module.d.ts']
        ].forEach(function (test) {
            succeeds([grammarFile, '-m', test[1], '-o', test[0], '--types']);
            assert.ok(fs.existsSync(path.join(dir, test[0])));
            assert.ok(fs.existsSync(path.join(dir, test[2])));
        });
        var inputFile = path.join(dir, 'input.txt');
        fs.writeFileSync(inputFile, 'x');
        ['exports.cjs', 'require.cjs', 'Object.js', 'Array.cjs', 'module.cjs', 'process.cjs']
            .forEach(function (file) {
                succeeds([grammarFile, '-o', file, '--types']);
                var output = path.join(dir, file);
                var generated = require(output);
                assert.deepEqual(Object.keys(generated).sort(), ['Parser', 'main', 'parse', 'parser']);
                assert.equal(generated.parse('x'), 'ok');
                assert.equal(generated.main(['jison', inputFile]), 'ok');
                var stdinOutput = execFileSync(process.execPath, [
                    '-e',
                    "process.stdout.write(String(require(process.argv[1]).main(['jison', '-'])));",
                    output
                ], { input: 'x', encoding: 'utf8' });
                assert.equal(stdinOutput, 'ok');
                execFileSync(process.execPath, [output, inputFile]);
                execFileSync(process.execPath, [output, '-'], { input: 'x' });
            });
        succeeds(['--json', '-o', 'console.cjs', '--types'], grammar);
        assert.equal(require(path.join(dir, 'console.cjs')).parse('x'), 'ok');

        var globalGrammar = JSON.parse(grammar);
        globalGrammar.bnf.S = [["x", "return jisonExternalValue;"]];
        var globalGrammarFile = path.join(dir, 'global.json');
        fs.writeFileSync(globalGrammarFile, JSON.stringify(globalGrammar));
        succeeds([globalGrammarFile, '-o', 'jisonExternalValue.cjs', '--types']);
        var globalOutput = execFileSync(process.execPath, [
            '-e',
            "globalThis.jisonExternalValue = 'global-ok'; " +
            "process.stdout.write(require(process.argv[1]).parse('x'));",
            path.join(dir, 'jisonExternalValue.cjs')
        ], { encoding: 'utf8' });
        assert.equal(globalOutput, 'global-ok');

        var customMainGrammar = JSON.parse(grammar);
        customMainGrammar.options = { moduleMain: "function (args) { return args.join('|'); }" };
        var customMainFile = path.join(dir, 'custom-main.json');
        fs.writeFileSync(customMainFile, JSON.stringify(customMainGrammar));
        succeeds([customMainFile, '-o', 'customMain.cjs', '--types']);
        assert.equal(require(path.join(dir, 'customMain.cjs')).main(['a', 'b']), 'a|b');

        succeeds([grammarFile, '-o', 'legacyName.cjs']);
        assert.ok(fs.readFileSync(path.join(dir, 'legacyName.cjs'), 'utf8')
            .includes('var legacyName ='));
        assert.equal(require(path.join(dir, 'legacyName.cjs')).parse('x'), 'ok');
        var external = JSON.stringify({ bnf: { S: [["x", "return 'ok';"]] } });
        succeeds(['-', lexicalFile, '--json', '-o', 'stdin.cjs', '--types'], external);
        assert.equal(require(path.join(dir, 'stdin.cjs')).parse('x'), 'ok');
        assert.ok(fs.existsSync(path.join(dir, 'stdin.d.cts')));
        succeeds(['-', '--json', '-o', 'stdin-no-types.cjs'], grammar);
        assert.equal(require(path.join(dir, 'stdin-no-types.cjs')).parse('x'), 'ok');
        var stdout = succeeds(['--json'], grammar);
        assert.ok(stdout.stdout.includes('exports.parser'));

        var selected = JSON.stringify({
            options: { moduleType: 'esm' },
            lex: { rules: [["x", "return 'x';"]] },
            bnf: { S: ["x"] }
        });
        succeeds(['--json', '-m', 'commonjs', '-o', 'selected.mjs', '--types'], selected);
        assert.ok(!fs.readFileSync(path.join(dir, 'selected.d.mts'), 'utf8').includes('function main'));

        fails([grammarFile, '--types'], /requires an output file/);
        fails(['--json', '--types'], /requires an output file/, grammar);
        fs.writeFileSync(path.join(dir, 'existing.cjs'), 'unchanged');
        fails([grammarFile, '-m', 'amd', '-o', 'existing.cjs', '--types'], /commonjs, es6, or esm/);
        assert.equal(fs.readFileSync(path.join(dir, 'existing.cjs'), 'utf8'), 'unchanged');
        fails([grammarFile, '-m', 'esm', '-o', 'wrong.cjs', '--types'], /interpreted as commonjs/);
        fails([grammarFile, '-m', 'commonjs', '-o', 'wrong.mjs', '--types'], /interpreted as esm/);
        fails([grammarFile, '-m', 'esm', '-o', 'wrong.js', '--types'], /interpreted as commonjs/);
        fails([grammarFile, '-m', 'commonjs', '-o', 'esm/wrong.js', '--types'], /interpreted as esm/);
        fails([grammarFile, '-o', 'wrong.txt', '--types'], /ending in .js, .mjs, or .cjs/);
        fails([grammarFile, '-o', '123.cjs', '--types'], /Invalid module name/);
        assert.ok(!fs.existsSync(path.join(dir, 'wrong.cjs')));
        assert.ok(!fs.existsSync(path.join(dir, 'wrong.d.cts')));
        assert.ok(!fs.existsSync(path.join(dir, '123.cjs')));

        fs.mkdirSync(path.join(dir, 'bad-package'));
        fs.writeFileSync(path.join(dir, 'bad-package', 'package.json'), '{');
        fails([grammarFile, '-o', 'bad-package/parser.js', '--types'], /SyntaxError/);
        assert.ok(!fs.existsSync(path.join(dir, 'bad-package', 'parser.js')));

        fs.mkdirSync(path.join(dir, 'blocked.d.cts'));
        fails([grammarFile, '-o', 'blocked.cjs', '--types'], /one or both outputs may be incomplete/);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
};

exports["test ES module without embedded lexer and with module include"] = function () {
    var grammar = {
        bnf: { "A": [["x", "return twice($1);"]] },
        moduleInclude: "function twice(value) { return value + value; }"
    };
    var gen = new Jison.Generator(grammar);
    var script = [
        "import assert from 'node:assert/strict';",
        "import { createRequire } from 'node:module';",
        "import { pathToFileURL } from 'node:url';",
        "const { parser } = await import(pathToFileURL(process.argv[1]));",
        "assert.equal(parser.lexer, undefined);",
        "const Lexer = createRequire(import.meta.url)(process.argv[2]);",
        "parser.lexer = new Lexer({ rules: [['x', \"return 'x';\"]] });",
        "assert.equal(parser.parse('x'), 'xx');"
    ].join('\n');

    runESModuleTest(gen.generateESModule(), script, [require.resolve('@ull-esit-pl/jison-lex')]);
};

exports["test CLI module formats"] = function () {
    var cli = path.resolve(__dirname, '../../lib/cli.js');
    var grammar = path.resolve(__dirname, '../../examples/calculator.jison');
    var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jison-cli-'));
    var files = [];

    try {
        [
            {name: 'es6', args: ['-m', 'es6'], extension: '.mjs'},
            {name: 'esm', args: ['--module-type', 'esm'], extension: '.mjs'},
            {name: 'parserDefault', args: [], extension: '.cjs'}
        ].forEach(function (format) {
            var file = path.join(dir, format.name + format.extension);
            files.push(file);
            execFileSync(process.execPath, [cli, grammar, '-o', file].concat(format.args));

            var script = format.extension === '.mjs'
                ? 'import(process.argv[1]).then(function (m) { if (Object.keys(m).join() !== "parser" || m.parser.parse("2+3") !== 5) throw Error("ES module failed"); });'
                : 'if (require(process.argv[1]).parse("2+3") !== 5) throw Error("parse failed");';
            execFileSync(process.execPath, ['-e', script, file]);
        });
    } finally {
        files.forEach(function (file) {
            if (fs.existsSync(file)) fs.unlinkSync(file);
        });
        fs.rmdirSync(dir);
    }
};

exports["test module generator with module name"] = function () {
    var lexData = {
        rules: [
           ["x", "return 'x';"],
           ["y", "return 'y';"]
        ]
    };
    var grammar = {
        tokens: "x y",
        startSymbol: "A",
        bnf: {
            "A" :[ 'A x',
                   'A y',
                   ''      ]
        }
    };

    var input = "xyxxxy";
    var gen = new Jison.Generator(grammar);
    gen.lexer = new Lexer(lexData);

    var parserSource = gen.generate({moduleType: "js", moduleName: "parsey"});
    eval(parserSource);

    assert.ok(parsey.parse(input));
};

exports["test module generator with namespaced module name"] = function () {
    var lexData = {
        rules: [
           ["x", "return 'x';"],
           ["y", "return 'y';"]
        ]
    };
    var grammar = {
        tokens: "x y",
        startSymbol: "A",
        bnf: {
            "A" :[ 'A x',
                   'A y',
                   ''      ]
        }
    };

    var compiler = {};

    var input = "xyxxxy";
    var gen = new Jison.Generator(grammar);
    gen.lexer = new Lexer(lexData);

    var parserSource = gen.generateModule({moduleName: "compiler.parser"});
    eval(parserSource);

    assert.ok(compiler.parser.parse(input));
};

exports["test module include"] = function () {
    var grammar = {
    "comment": "ECMA-262 5th Edition, 15.12.1 The JSON Grammar. (Incomplete implementation)",
    "author": "Zach Carter",

    "lex": {
        "macros": {
            "digit": "[0-9]",
            "exp": "([eE][-+]?{digit}+)"
        },
        "rules": [
            ["\\s+", "/* skip whitespace */"],
            ["-?{digit}+(\\.{digit}+)?{exp}?", "return 'NUMBER';"],
            ["\"[^\"]*", function(){
                if(yytext.charAt(yyleng-1) == '\\') {
                    // remove escape
                    yytext = yytext.substr(0,yyleng-2);
                    this.more();
                } else {
                    yytext = yytext.substr(1); // swallow start quote
                    this.input(); // swallow end quote
                    return "STRING";
                }
            }],
            ["\\{", "return '{'"],
            ["\\}", "return '}'"],
            ["\\[", "return '['"],
            ["\\]", "return ']'"],
            [",", "return ','"],
            [":", "return ':'"],
            ["true\\b", "return 'TRUE'"],
            ["false\\b", "return 'FALSE'"],
            ["null\\b", "return 'NULL'"]
        ]
    },

    "tokens": "STRING NUMBER { } [ ] , : TRUE FALSE NULL",
    "start": "JSONText",

    "bnf": {
        "JSONString": [ "STRING" ],

        "JSONNumber": [ "NUMBER" ],

        "JSONBooleanLiteral": [ "TRUE", "FALSE" ],


        "JSONText": [ "JSONValue" ],

        "JSONValue": [ "JSONNullLiteral",
                       "JSONBooleanLiteral",
                       "JSONString",
                       "JSONNumber",
                       "JSONObject",
                       "JSONArray" ],

        "JSONObject": [ "{ }",
                        "{ JSONMemberList }" ],

        "JSONMember": [ "JSONString : JSONValue" ],

        "JSONMemberList": [ "JSONMember",
                              "JSONMemberList , JSONMember" ],

        "JSONArray": [ "[ ]",
                       "[ JSONElementList ]" ],

        "JSONElementList": [ "JSONValue",
                             "JSONElementList , JSONValue" ]
    }
};

    var gen = new Jison.Generator(grammar);

    var parserSource = gen.generateModule();
    eval(parserSource);

    assert.ok(parser.parse(JSON.stringify(grammar.bnf)));
};

exports["test module include code"] = function () {
    var lexData = {
        rules: [
           ["y", "return 'y';"]
        ]
    };
    var grammar = {
        bnf: {
            "E"   :[ ["E y", "return test();"],
                     "" ]
        },
        moduleInclude: "function test(val) { return 1; }"
    };

    var gen = new Jison.Generator(grammar);
    gen.lexer = new Lexer(lexData);

    var parserSource = gen.generateCommonJSModule();
    var exports = {};
    eval(parserSource);

    assert.equal(parser.parse('y'), 1, "semantic action");
};

exports["test lexer module include code"] = function () {
    var lexData = {
        rules: [
           ["y", "return test();"]
        ],
        moduleInclude: "function test() { return 1; }"
    };
    var grammar = {
        bnf: {
            "E"   :[ ["E y", "return $2;"],
                     "" ]
        }
    };

    var gen = new Jison.Generator(grammar);
    gen.lexer = new Lexer(lexData);

    var parserSource = gen.generateCommonJSModule();
    var exports = {};
    eval(parserSource);

    assert.equal(parser.parse('y'), 1, "semantic action");
};

exports["test generated parser instance creation"] = function () {
    var grammar = {
        lex: {
            rules: [
               ["y", "return 'y'"]
            ]
        },
        bnf: {
            "E"   :[ ["E y", "return $2;"],
                     "" ]
        }
    };

    var gen = new Jison.Generator(grammar);

    var parserSource = gen.generateModule();
    eval(parserSource);

    var p = new parser.Parser;

    assert.equal(p.parse('y'), 'y', "semantic action");

    parser.blah = true;

    assert.notEqual(parser.blah, p.blah, "shouldn't inherit props");
};

exports["test module include code using generator from parser"] = function () {
    var lexData = {
        rules: [
           ["y", "return 'y';"]
        ]
    };
    var grammar = {
        bnf: {
            "E"   :[ ["E y", "return test();"],
                     "" ]
        },
        moduleInclude: "function test(val) { return 1; }"
    };

    var gen = new Jison.Parser(grammar);
    gen.lexer = new Lexer(lexData);

    var parserSource = gen.generateCommonJSModule();
    var exports = {};
    eval(parserSource);

    assert.equal(parser.parse('y'), 1, "semantic action");
};

exports["test module include with each generator type"] = function () {
    var lexData = {
        rules: [
           ["y", "return 'y';"]
        ]
    };
    var grammar = {
        bnf: {
            "E"   :[ ["E y", "return test();"],
                     "" ]
        },
        moduleInclude: "var TEST_VAR;"
    };

    var gen = new Jison.Parser(grammar);
    gen.lexer = new Lexer(lexData);
    ['generateModule', 'generateAMDModule', 'generateCommonJSModule', 'generateESModule']
    .map(function(type) {
      var source = gen[type]();
      assert.ok(/TEST_VAR/.test(source), type + " supports module include");
    });
};

// test for issue #246
exports["test compiling a parser/lexer"] = function () {
    var grammar =
      '// Simple "happy happy joy joy" parser, written by Nolan Lawson\n' +
      '// Based on the song of the same name.\n\n' +
      '%lex\n%%\n\n\\s+                   /* skip whitespace */\n' +
      '("happy")             return \'happy\'\n' +
      '("joy")               return \'joy\'\n' +
      '<<EOF>>               return \'EOF\'\n\n' +
      '/lex\n\n%start expressions\n\n' +
      '%ebnf\n\n%%\n\n' +
      'expressions\n    : e EOF\n        {return $1;}\n    ;\n\n' +
      'e\n    : phrase+ \'joy\'? -> $1 + \' \' + yytext \n    ;\n\n' +
      'phrase\n    : \'happy\' \'happy\' \'joy\' \'joy\' ' +
      ' -> [$1, $2, $3, $4].join(\' \'); \n    ;';

    var parser = new Jison.Parser(grammar);
    var generated = parser.generate();

    var tmpFile = path.resolve(__dirname, 'tmp-parser.js');
    fs.writeFileSync(tmpFile, generated);
    var parser2 = require('./tmp-parser');

    assert.ok(parser.parse('happy happy joy joy joy') === 'happy happy joy joy joy',
      'original parser works');
    assert.ok(parser2.parse('happy happy joy joy joy') === 'happy happy joy joy joy',
      'generated parser works');
    fs.unlinkSync(tmpFile);
};
