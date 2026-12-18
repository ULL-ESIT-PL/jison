var fs = require("fs");
var os = require("os");
var path = require("path");
var execFileSync = require("child_process").execFileSync;

var root = path.resolve(__dirname, "../..");
var npm = process.env.npm_execpath;

if (!npm) {
    throw new Error("Run these tests with npm run test:types");
}

var dir = fs.mkdtempSync(path.join(os.tmpdir(), "jison-types-"));
var standalone = fs.mkdtempSync(path.join(os.tmpdir(), "jison-generated-types-"));

try {
    var pack = JSON.parse(execFileSync(process.execPath, [
        npm, "pack", "--json", "--ignore-scripts", "--pack-destination", dir
    ], { cwd: root, encoding: "utf8" }));
    var files = pack[0].files.map(function(file) { return file.path; });
    if (files.indexOf("lib/jison.d.ts") === -1) {
        throw new Error("The package does not contain lib/jison.d.ts");
    }

    fs.writeFileSync(path.join(dir, "package.json"), '{"private":true}\n');
    var lexRoot = path.join(root, "node_modules", "@ull-esit-pl", "jison-lex");
    var lexPack = JSON.parse(execFileSync(process.execPath, [
        npm, "pack", "--json", "--ignore-scripts", "--pack-destination", dir,
        lexRoot
    ], { cwd: root, encoding: "utf8" }));
    execFileSync(process.execPath, [
        npm, "install", "--ignore-scripts", "--no-save", "--no-audit", "--no-fund",
        "--package-lock=false",
        path.join(dir, pack[0].filename),
        path.join(dir, lexPack[0].filename)
    ], { cwd: dir, stdio: "inherit" });

    ["consumer.cts", "consumer.mts", "bundler.ts", "tsconfig.node.json",
        "tsconfig.bundler.json", "runtime.cjs"].forEach(function(file) {
        fs.copyFileSync(path.join(__dirname, file), path.join(dir, file));
    });

    var packageDir = path.join(dir, "node_modules", "@ull-esit-pl", "jison");
    var cli = path.join(packageDir, "lib", "cli.js");
    var grammar = {
        lex: { rules: [["x", "return 'x';"]] },
        bnf: { S: [["x", "return yy.prefix + (suffix || '!');"]] },
        parseParams: ["suffix"]
    };
    var grammarFile = path.join(standalone, "grammar.json");
    fs.writeFileSync(grammarFile, JSON.stringify(grammar));
    fs.writeFileSync(path.join(standalone, "input.txt"), "x");
    ["commonjs", "esm"].forEach(function(format) {
        fs.mkdirSync(path.join(standalone, format));
        fs.writeFileSync(path.join(standalone, format, "package.json"),
            JSON.stringify({ type: format === "esm" ? "module" : "commonjs" }));
    });
    [
        ["commonjs", "typed-cjs.cjs"],
        ["commonjs", "exports.cjs"],
        ["commonjs", "Object.cjs"],
        ["esm", "typed-esm.mjs"],
        ["commonjs", "commonjs/parser.js"],
        ["esm", "esm/parser.js"]
    ].forEach(function(test) {
        execFileSync(process.execPath, [
            cli, grammarFile, "-m", test[0], "-o", path.join(standalone, test[1]), "--types"
        ], { stdio: "inherit" });
    });
    var Jison = require(path.join(packageDir, "lib", "jison.js"));
    var external = new Jison.Generator({ bnf: { S: [["x", "return 42;"]] } });
    fs.writeFileSync(path.join(standalone, "external.mjs"), external.generateESModule());
    fs.writeFileSync(path.join(standalone, "external.d.mts"), external.generateTypes("esm"));
    ["generated.cts", "generated.mts", "generated-bundler.ts", "generated-runtime.cjs"]
        .forEach(function(file) {
            fs.copyFileSync(path.join(__dirname, file), path.join(standalone, file));
        });
    fs.writeFileSync(path.join(standalone, "tsconfig.node.json"), JSON.stringify({
        compilerOptions: { strict: true, noEmit: true, module: "NodeNext", moduleResolution: "NodeNext" },
        files: ["generated.cts", "generated.mts"]
    }));
    fs.writeFileSync(path.join(standalone, "tsconfig.bundler.json"), JSON.stringify({
        compilerOptions: { strict: true, noEmit: true, module: "ESNext", moduleResolution: "bundler" },
        files: ["generated-bundler.ts"]
    }));

    ["typescript-min", "typescript"].forEach(function(compiler) {
        ["tsconfig.node.json", "tsconfig.bundler.json"].forEach(function(config) {
            console.log("Checking " + compiler + " with " + config);
            execFileSync(process.execPath, [
                path.join(root, "node_modules", compiler, "bin", "tsc"),
                "--project", path.join(dir, config)
            ], { stdio: "inherit" });
            console.log("Checking standalone parsers with " + compiler + " and " + config);
            execFileSync(process.execPath, [
                path.join(root, "node_modules", compiler, "bin", "tsc"),
                "--project", path.join(standalone, config)
            ], { stdio: "inherit" });
        });
    });
    execFileSync(process.execPath, [path.join(dir, "runtime.cjs")], {
        cwd: dir, stdio: "inherit"
    });
    execFileSync(process.execPath, [path.join(standalone, "generated-runtime.cjs")], {
        cwd: standalone, stdio: "inherit"
    });
} finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(standalone, { recursive: true, force: true });
}
