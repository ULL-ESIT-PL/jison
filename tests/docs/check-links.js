var fs = require("fs");
var path = require("path");

var root = path.resolve(__dirname, "../..");
var docs = path.join(root, "docs");
var broken = [];

function walk(directory) {
    fs.readdirSync(directory, { withFileTypes: true }).forEach(function (entry) {
        var file = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            walk(file);
        } else if (entry.isFile() && entry.name.endsWith(".html")) {
            audit(file);
        }
    });
}

function audit(file) {
    var html = fs.readFileSync(file, "utf8");
    var matches = html.matchAll(/(?:href|src)="([^"]+)"/g);
    for (var match of matches) {
        var href = match[1];
        if (/^(?:https?:|mailto:|#)/.test(href) || /^\/\//.test(href)) continue;
        var clean = decodeURIComponent(href.split("#")[0].split("?")[0]);
        if (!clean) continue;
        var target = path.resolve(path.dirname(file), clean);
        if (!fs.existsSync(target)) {
            broken.push({
                file: path.relative(docs, file),
                href: href
            });
        }
    }
}

if (!fs.existsSync(docs)) {
    throw new Error("docs/ does not exist; run npm run docs first");
}

walk(docs);

if (broken.length) {
    console.error("Broken relative links in generated documentation:");
    broken.forEach(function (item) {
        console.error("- " + item.file + ": " + item.href);
    });
    process.exit(1);
}

console.log("JSDoc relative-link check passed");
