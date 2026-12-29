#!/usr/bin/env node

/**
 * Parses command-line arguments using Commander.
 * @returns {Object} CLI options and positional arguments.
 * @private
 */
function getCommandlineOptions () {
    "use strict";
    var version = require('../package.json').version;
    const { Command } = require('commander');
    const program = new Command();

    program
        .version(version, '-V, --version')
        .argument('[file]', 'file containing a grammar (omit or use "-" for stdin)')
        .argument('[lexfile]', 'file containing a lexical grammar')
        .option('-j, --json', 'force jison to expect a grammar in JSON format')
        .option('-J, --to-json', 'output the parsed grammar as JSON instead of generating a parser')
        .option('-o, --outfile <FILE>', 'output filename (also the base module name for a generated parser)')
        .option('-t, --debug', 'Debug mode')
        .option('-m, --module-type <TYPE>', 'The type of module to generate (commonjs, amd, js, es6, esm)', 'commonjs')
        .option('--module-name <NAME>', 'Identifier for the generated parser (only for commonjs and js)')
        .option('-p, --parser-type <TYPE>', 'The type of algorithm to use for the parser (lr0, slr, lalr, lr; default: lalr)')
        .option('--types', 'Generate a TypeScript declaration alongside the parser (requires -o)')
        .parse();

    const opts = program.opts();
    const args = program.args;
    
    // Map positional arguments to option names for backward compatibility
    if (args[0]) opts.file = args[0];
    if (args[1]) opts.lexfile = args[1];
    
    return opts;
}

var cli = module.exports;

/**
 * Generates parser files or JSON from a grammar and optional lexer.
 * Reads a grammar file, JSON grammar, or stdin. The first positional
 * argument may be `-` to select stdin explicitly.
 * @param {Object} opts Command-line options.
 * @param {string} [opts.file] Grammar file or `-` for stdin.
 * @param {string} [opts.lexfile] External lexer grammar file.
 * @param {boolean} [opts.json] Parse the grammar as JSON5.
 * @param {boolean} [opts.toJson] Output the parsed grammar as JSON.
 * @param {string} [opts.outfile] Output filename.
 * @param {string} [opts.moduleType] Module format.
 * @param {string} [opts.moduleName] Explicit parser identifier.
 * @param {boolean} [opts.types] Generate a standalone TypeScript declaration.
 * @returns {void}
 * @throws {Error} If `--types` lacks `-o` or is combined with `--to-json`, the grammar or lexer is invalid,
 * module names or output paths are invalid, or output cannot be written.
 */
cli.main = function cliMain(opts) {
    "use strict";
    opts = opts || {};
    var explicitModuleName = opts.moduleName !== undefined;

    if (opts.toJson && opts.types) {
        throw new Error('--to-json cannot be combined with --types');
    }
    if (opts.types && !opts.outfile) {
        throw new Error('--types requires an output file specified with -o');
    }
    if (explicitModuleName) {
        validateModuleName(opts.moduleName, '--module-name');
    }

    function processGrammar(raw, lex, opts) {
        var grammar,
        parser;
        grammar = cli.processGrammars(raw, lex, opts.json);
        parser = cli.generateParserString(opts, grammar);
        return parser;
    }

    function processInputFile () {
        var fs = require('fs');
        var path = require('path');

        // getting raw files
        var lex;
        if (opts.lexfile) {
            lex = fs.readFileSync(path.normalize(opts.lexfile), 'utf8');
        }
        var raw = fs.readFileSync(path.normalize(opts.file), 'utf8');

        // making best guess at json mode
        opts.json = path.extname(opts.file) === '.json' || opts.json;

        if (opts.toJson) {
            writeJsonOutput(raw, lex);
            return;
        }

        // setting output file name and module name based on input file name
        // if they aren't specified.
        var name = path.basename((opts.outfile || opts.file));

        name = name.replace(/\..*$/g, '');

        opts.outfile = opts.outfile || (name + '.js');
        if (!opts.moduleName && name) {
            opts.moduleName = name.replace(/-\w/g,
                    function (match) {
                    return match.charAt(1).toUpperCase();
                });
        }

        if (opts.types) {
            writeTypedOutput(raw, lex);
        } else {
            var parser = processGrammar(raw, lex, opts);
            fs.writeFileSync(opts.outfile, parser);
        }
    }

    function readin(cb) {
        var stdin = process.openStdin(),
        data = '';

        stdin.setEncoding('utf8');
        stdin.addListener('data', function (chunk) {
            data += chunk;
        });
        stdin.addListener('end', function () {
            cb(data);
        });
    }

    function processStdin () {
        if (process.stdin.isTTY) {
            process.stderr.write('Reading grammar from stdin; press Ctrl-D to finish.\n');
        }
        readin(function (raw) {
            if (opts.toJson) {
                var fs = require('fs');
                var path = require('path');
                var lex = opts.lexfile ? fs.readFileSync(path.normalize(opts.lexfile), 'utf8') : null;
                writeJsonOutput(raw, lex);
            } else if (opts.types) {
                var fs = require('fs');
                var path = require('path');
                var lex = opts.lexfile ? fs.readFileSync(path.normalize(opts.lexfile), 'utf8') : null;
                var name = path.basename(opts.outfile).replace(/\..*$/g, '');
                if (!opts.moduleName && name) {
                    opts.moduleName = name.replace(/-\w/g, function (match) {
                        return match.charAt(1).toUpperCase();
                    });
                }
                writeTypedOutput(raw, lex);
            } else {
                if (opts.outfile && !opts.moduleName) {
                    var fs = require('fs');
                    var path = require('path');
                    var name = path.basename(opts.outfile).replace(/\..*$/g, '');
                    opts.moduleName = name.replace(/-\w/g, function (match) {
                        return match.charAt(1).toUpperCase();
                    });
                }
                var parser = processGrammar(raw, null, opts);
                if (opts.outfile) {
                    require('fs').writeFileSync(opts.outfile, parser);
                } else {
                    console.log(parser);
                }
            }
        });
    }

    function writeJsonOutput(raw, lex) {
        if (lex === '') {
            throw new Error('Could not parse lex grammar: file is empty');
        }
        var grammar = cli.processGrammars(raw, lex, opts.json);
        var output = JSON.stringify(grammar, null, 2) + '\n';
        if (opts.outfile) {
            require('fs').writeFileSync(opts.outfile, output);
        } else {
            process.stdout.write(output);
        }
    }

    function writeTypedOutput(raw, lex) {
        var fs = require('fs');
        var grammar = cli.processGrammars(raw, lex, opts.json);
        var result = createGenerator(opts, grammar);
        if (typeof result.generator.generateTypes !== 'function') {
            throw new Error('--types requires a parser generator that supports declarations');
        }
        var types = result.generator.generateTypes();
        var typeOutput = declarationPath(opts.outfile, result.generator.options.moduleType);
        validateModuleName(result.settings.moduleName);
        var settings = result.settings;
        if (!explicitModuleName && (result.generator.options.moduleType === undefined ||
                result.generator.options.moduleType === 'commonjs')) {
            settings = Object.assign({}, settings, { moduleName: 'parser' });
        }
        var parser = result.generator.generate(settings);
        try {
            fs.writeFileSync(opts.outfile, parser);
            fs.writeFileSync(typeOutput, types);
        } catch (error) {
            throw new Error('Failed to write parser and declarations; one or both outputs may be incomplete', { cause: error });
        }
    }

    // if an input file wasn't given, assume input on stdin
    if (opts.file && opts.file !== '-') {
        processInputFile();
    } else {
        processStdin();
    }
};

function declarationPath(output, moduleType) {
    var fs = require('fs');
    var path = require('path');
    var ext = path.extname(output);
    var expected;
    if (ext === '.mjs') {
        expected = 'esm';
    } else if (ext === '.cjs') {
        expected = 'commonjs';
    } else if (ext === '.js') {
        var dir = path.dirname(path.resolve(output));
        while (true) {
            var packageFile = path.join(dir, 'package.json');
            var contents;
            try {
                contents = fs.readFileSync(packageFile, 'utf8');
            } catch (error) {
                if (error.code !== 'ENOENT') throw error;
            }
            if (contents !== undefined) {
                var pkg = JSON.parse(contents);
                if (!pkg || typeof pkg !== 'object' || Array.isArray(pkg)) {
                    throw new Error('Invalid package.json: ' + packageFile);
                }
                expected = pkg.type === 'module' ? 'esm' : 'commonjs';
                break;
            }
            var parent = path.dirname(dir);
            if (parent === dir) {
                expected = 'commonjs';
                break;
            }
            dir = parent;
        }
    } else {
        throw new Error('--types requires an output ending in .js, .mjs, or .cjs');
    }
    var actual = moduleType === 'es6' || moduleType === 'esm' ? 'esm' : 'commonjs';
    if (actual !== expected) {
        throw new Error('Output ' + output + ' is interpreted as ' + expected +
            ', but the selected module format is ' + actual);
    }
    return output.slice(0, -ext.length) +
        (ext === '.mjs' ? '.d.mts' : ext === '.cjs' ? '.d.cts' : '.d.ts');
}

function validateModuleName(name, option) {
    if (!option && (name === undefined || name === '')) return;
    var context = option || '--types';
    if (typeof name !== 'string' || !/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name)) {
        throw new Error('Invalid module name for ' + context + ': ' + String(name));
    }
    try {
        require('espree').parse('var ' + name + ';', { ecmaVersion: 5 });
    } catch (error) {
        throw new Error('Invalid module name for ' + context + ': ' + name, { cause: error });
    }
}

function createGenerator(opts, grammar) {
    "use strict";
    opts = opts || {};
    var jison = require('./jison.js');

    var settings = grammar.options || {};

    if (opts['parserType']) {
        settings.type = opts['parserType'];
    }
    if (opts.moduleName) {
        settings.moduleName = opts.moduleName;
    }
    settings.debug = opts.debug;
    if (!settings.moduleType) {
        settings.moduleType = opts.moduleType || opts['module-type'];
    }

    var generator = new jison.Generator(grammar, settings);
    return { generator: generator, settings: settings };
}

cli.generateParserString = function generateParserString(opts, grammar) {
    var result = createGenerator(opts, grammar);
    return result.generator.generate(result.settings);
};

cli.processGrammars = function processGrammars(file, lexFile, jsonMode) {
    "use strict";
    lexFile = lexFile || false;
    jsonMode = jsonMode || false;
    var ebnfParser = require('ebnf-parser');
    var json5 = require('json5');
    var grammar;
    try {
        if (jsonMode) {
            grammar = json5.parse(file);
        } else {
            grammar = ebnfParser.parse(file);
        }
    } catch (e) {
        throw new Error('Could not parse jison grammar');
    }
    try {
        if (lexFile) {
            grammar.lex = require('lex-parser').parse(lexFile);
        }
    } catch (e) {
        throw new Error('Could not parse lex grammar');
    }
    return grammar;
};


if (require.main === module) {
    var opts = getCommandlineOptions();
    cli.main(opts);
}
