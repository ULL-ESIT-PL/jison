var fs = require("fs");
var os = require("os");
var path = require("path");
var execFileSync = require("child_process").execFileSync;

var root = path.resolve(__dirname, "../..");
var npm = process.env.npm_execpath;

if (!npm) {
    throw new Error("Run these tests with npm run test:consumer");
}

var dir = fs.mkdtempSync(path.join(os.tmpdir(), "jison-consumer-"));
var standalone = fs.mkdtempSync(path.join(os.tmpdir(), "jison-standalone-parser-"));

try {
    fs.writeFileSync(path.join(dir, "package.json"), '{"private":true}\n');

    var jisonPack = JSON.parse(execFileSync(process.execPath, [
        npm, "pack", "--json", "--ignore-scripts", "--pack-destination", dir
    ], { cwd: root, encoding: "utf8" }));

    var lexRoot = path.join(root, "node_modules", "@ull-esit-pl", "jison-lex");
    var lexPack = JSON.parse(execFileSync(process.execPath, [
        npm, "pack", "--json", "--ignore-scripts", "--pack-destination", dir,
        lexRoot
    ], { cwd: root, encoding: "utf8" }));

    execFileSync(process.execPath, [
        npm, "install", "--ignore-scripts", "--no-save", "--no-audit", "--no-fund",
        "--package-lock=false",
        path.join(dir, jisonPack[0].filename),
        path.join(dir, lexPack[0].filename)
    ], { cwd: dir, stdio: "inherit" });

    var packageDir = path.join(dir, "node_modules", "@ull-esit-pl", "jison");
    var cli = path.join(packageDir, "lib", "cli.js");
    var grammarFile = path.join(dir, "calculator.json");
    fs.writeFileSync(grammarFile, JSON.stringify({
        lex: { rules: [["x", "return 'x';"]] },
        bnf: { S: [["x", "return 'ok';"]] }
    }));

    var commonJSParser = path.join(dir, "calculator.cjs");
    var esmParser = path.join(dir, "calculator.mjs");
    execFileSync(process.execPath, [
        cli, grammarFile, "-m", "commonjs", "-o", commonJSParser, "--types"
    ], { cwd: dir, stdio: "inherit" });
    execFileSync(process.execPath, [
        cli, grammarFile, "-m", "esm", "-o", esmParser, "--types"
    ], { cwd: dir, stdio: "inherit" });

    fs.writeFileSync(path.join(dir, "runtime.cjs"), [
        'const assert = require("node:assert/strict");',
        'const Jison = require("@ull-esit-pl/jison");',
        'const commonJS = require("./calculator.cjs");',
        'const parser = new Jison.Parser({',
        '  lex: { rules: [["x", "return \\"x\\";"]] },',
        '  bnf: { S: [["x", "return true;"]] }',
        '});',
        'assert.equal(parser.parse("x"), true);',
        'assert.equal(commonJS.parse("x"), "ok");',
        '(async () => {',
        '  const esm = await import("./calculator.mjs");',
        '  assert.equal(esm.parser.parse("x"), "ok");',
        '})();'
    ].join("\n"));
    execFileSync(process.execPath, [path.join(dir, "runtime.cjs")], {
        cwd: dir,
        stdio: "inherit"
    });

    fs.copyFileSync(commonJSParser, path.join(standalone, "calculator.cjs"));
    fs.copyFileSync(path.join(dir, "calculator.d.cts"), path.join(standalone, "calculator.d.cts"));
    fs.copyFileSync(esmParser, path.join(standalone, "calculator.mjs"));
    fs.copyFileSync(path.join(dir, "calculator.d.mts"), path.join(standalone, "calculator.d.mts"));

    fs.writeFileSync(path.join(standalone, "consumer.cts"), [
        'import generated = require("./calculator.cjs");',
        'const typed = generated.parser as generated.Parser<string, {}, []>;',
        'const result: string | boolean = typed.parse("x");',
        'void result;',
        'const parsed: unknown = generated.parse("x");',
        'void parsed;'
    ].join("\n"));
    fs.writeFileSync(path.join(standalone, "consumer.mts"), [
        'import { parser, type Parser } from "./calculator.mjs";',
        'const typed = parser as Parser<string, {}, []>;',
        'const result: string | boolean = typed.parse("x");',
        'void result;'
    ].join("\n"));
    fs.writeFileSync(path.join(standalone, "tsconfig.json"), JSON.stringify({
        compilerOptions: {
            strict: true,
            noEmit: true,
            module: "NodeNext",
            moduleResolution: "NodeNext"
        },
        files: ["consumer.cts", "consumer.mts"]
    }));

    execFileSync(process.execPath, [
        path.join(root, "node_modules", "typescript", "bin", "tsc"),
        "--project",
        path.join(standalone, "tsconfig.json")
    ], { cwd: standalone, stdio: "inherit" });

    console.log("Independent Jison consumer test passed");
} finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(standalone, { recursive: true, force: true });
}
