var fs = require("fs");
var path = require("path");

var root = path.resolve(__dirname, "../..");
var docs = path.join(root, "docs");
var broken = [];
var versionedLocalPaths = [];
var externalLinks = [];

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
        if (/^https?:\/\//.test(href)) {
            externalLinks.push(href);
            try {
                new URL(href);
            } catch (error) {
                broken.push({
                    file: path.relative(docs, file),
                    href: href
                });
            }
            continue;
        }
        if (/^(?:https?:|mailto:|#)/.test(href) || /^\/\//.test(href)) continue;
        var clean = decodeURIComponent(href.split("#")[0].split("?")[0]);
        if (!clean) continue;
        if (/^(?:\/Users\/|[A-Za-z]:[\\/]|file:)/.test(clean) ||
                /(?:^|\/)\.env(?:$|\/)/.test(clean)) {
            versionedLocalPaths.push({
                file: path.relative(docs, file),
                href: href
            });
        }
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

var packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
var homeHtml = fs.readFileSync(path.join(docs, "index.html"), "utf8");
if (!homeHtml.includes("<strong>Documentation version:</strong> " + packageJson.version + "</p>")) {
    console.error("docs/index.html does not match package.json version " + packageJson.version);
    process.exit(1);
}

walk(docs);

if (broken.length || versionedLocalPaths.length) {
    console.error("Broken relative links in generated documentation:");
    broken.forEach(function (item) {
        console.error("- " + item.file + ": " + item.href);
    });
    versionedLocalPaths.forEach(function (item) {
        console.error("- " + item.file + ": local/private path " + item.href);
    });
    process.exit(1);
}

console.log("JSDoc link check passed (" + externalLinks.length + " external links)");
