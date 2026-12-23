/*
generate.test.js 

Comprueba que la versión de la documentación se genera correctamente:

1. Crea un proyecto temporal con una portada de prueba.
2. Verifica que el HTML muestra la versión del paquete y que el Markdown conserva {{VERSION}}.
3. Cambia la versión y comprueba que la validación detecta el HTML desactualizado y que, al regenerarlo, muestra la nueva versión.
4. Comprueba que la generación falla si falta el marcador.

Después elimina el proyecto temporal. 
La prueba se ejecuta con `npm run docs:check`.
*/
var assert = require("node:assert/strict");
var fs = require("node:fs");
var os = require("node:os");
var path = require("node:path");
var spawnSync = require("node:child_process").spawnSync;
var test = require("node:test");

var root = path.resolve(__dirname, "../..");

test("documentation follows the package version and rejects a missing marker", function (t) {
    var fixture = fs.mkdtempSync(path.join(os.tmpdir(), "jison-docs-test-"));
    t.after(function () {
        fs.rmSync(fixture, { recursive: true, force: true });
    });
    fs.mkdirSync(path.join(fixture, "docs"));
    fs.mkdirSync(path.join(fixture, "scripts"));
    fs.mkdirSync(path.join(fixture, "tests", "docs"), { recursive: true });
    fs.copyFileSync(path.join(root, "scripts", "generate-docs.js"), path.join(fixture, "scripts", "generate-docs.js"));
    fs.copyFileSync(path.join(root, "tests", "docs", "check-links.js"), path.join(fixture, "tests", "docs", "check-links.js"));
    fs.writeFileSync(path.join(fixture, "jsdoc.json"), JSON.stringify({
        source: { include: ["example.js"] },
        opts: { destination: "./docs" },
        plugins: ["plugins/markdown"]
    }));
    fs.writeFileSync(path.join(fixture, "example.js"), "/** Example. */\n");
    var home = path.join(fixture, "docs", "home.md");
    fs.writeFileSync(home, "# Example\n\n**Documentation version:** {{VERSION}}\n");

    function run(script) {
        return spawnSync(process.execPath, [path.join(fixture, script)], {
            cwd: fixture,
            encoding: "utf8",
            env: Object.assign({}, process.env, {
                NODE_PATH: [path.join(root, "node_modules"), process.env.NODE_PATH].filter(Boolean).join(path.delimiter)
            })
        });
    }

    function setVersion(version) {
        fs.writeFileSync(path.join(fixture, "package.json"), JSON.stringify({ version: version }));
    }

    setVersion("1.2.3");
    var result = run("scripts/generate-docs.js");
    assert.equal(result.status, 0, result.stderr);
    assert.match(fs.readFileSync(path.join(fixture, "docs", "index.html"), "utf8"), /Documentation version:<\/strong> 1\.2\.3<\/p>/);
    assert.match(fs.readFileSync(home, "utf8"), /\{\{VERSION\}\}/);
    assert.equal(run("tests/docs/check-links.js").status, 0);

    setVersion("2.0.0");
    assert.notEqual(run("tests/docs/check-links.js").status, 0);
    result = run("scripts/generate-docs.js");
    assert.equal(result.status, 0, result.stderr);
    assert.match(fs.readFileSync(path.join(fixture, "docs", "index.html"), "utf8"), /Documentation version:<\/strong> 2\.0\.0<\/p>/);
    assert.equal(run("tests/docs/check-links.js").status, 0);

    fs.writeFileSync(home, "# Example\n");
    result = run("scripts/generate-docs.js");
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /must contain exactly one/);
});
