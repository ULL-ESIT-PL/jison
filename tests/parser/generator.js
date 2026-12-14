var Jison = require("../setup").Jison,
    Lexer = require("../setup").Lexer,
    assert = require("assert");

var fs = require('fs');
var os = require('os');
var path = require('path');
var execFileSync = require('child_process').execFileSync;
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
