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

try {
    var pack = JSON.parse(execFileSync(process.execPath, [
        npm, "pack", "--json", "--ignore-scripts", "--pack-destination", dir
    ], { cwd: root, encoding: "utf8" }));
    var files = pack[0].files.map(function(file) { return file.path; });
    if (files.indexOf("lib/jison.d.ts") === -1) {
        throw new Error("The package does not contain lib/jison.d.ts");
    }

    fs.writeFileSync(path.join(dir, "package.json"), '{"private":true}\n');
    execFileSync(process.execPath, [
        npm, "install", "--ignore-scripts", "--no-save", "--no-audit", "--no-fund",
        "--package-lock=false", "--globalconfig", path.join(root, ".npmrc"),
        path.join(dir, pack[0].filename)
    ], { cwd: dir, stdio: "inherit" });

    ["consumer.cts", "consumer.mts", "bundler.ts", "tsconfig.node.json",
        "tsconfig.bundler.json", "runtime.cjs"].forEach(function(file) {
        fs.copyFileSync(path.join(__dirname, file), path.join(dir, file));
    });

    ["typescript-min", "typescript"].forEach(function(compiler) {
        ["tsconfig.node.json", "tsconfig.bundler.json"].forEach(function(config) {
            console.log("Checking " + compiler + " with " + config);
            execFileSync(process.execPath, [
                path.join(root, "node_modules", compiler, "bin", "tsc"),
                "--project", path.join(dir, config)
            ], { stdio: "inherit" });
        });
    });
    execFileSync(process.execPath, [path.join(dir, "runtime.cjs")], {
        cwd: dir, stdio: "inherit"
    });
} finally {
    fs.rmSync(dir, { recursive: true, force: true });
}
