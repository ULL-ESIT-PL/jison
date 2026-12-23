/*
generate-docs.js 

Genera la documentación con la versión actual del paquete:

1. Lee la versión de package.json y el marcador {{VERSION}} de home.md.
2. Crea una copia temporal de la portada con la versión sustituida.
3. Ejecuta JSDoc con esa copia y elimina los archivos temporales, incluso si hay un error.
4. Se ejecuta mediante `npm run docs` y no modifica el `home.md` original.
*/
var fs = require("fs");
var os = require("os");
var path = require("path");
var spawnSync = require("child_process").spawnSync;

var root = path.resolve(__dirname, "..");
var home = fs.readFileSync(path.join(root, "docs", "home.md"), "utf8");
var version = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version;
var marker = "{{VERSION}}";

if (home.split(marker).length !== 2) {
    throw new Error("docs/home.md must contain exactly one " + marker + " marker");
}

var temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "jison-docs-"));
try {
    var readme = path.join(temporaryDirectory, "home.md");
    fs.writeFileSync(readme, home.replace(marker, function () { return version; }));
    var result = spawnSync(process.execPath, [
        require.resolve("jsdoc/jsdoc.js"),
        "-c", path.join(root, "jsdoc.json"),
        "-R", readme
    ], { cwd: root, stdio: "inherit" });
    if (result.error) throw result.error;
    if (result.status !== 0) {
        throw new Error("JSDoc failed" + (result.signal ? " with signal " + result.signal : " with exit code " + result.status));
    }
} finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
}
