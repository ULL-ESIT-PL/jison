#!/usr/bin/env node
/*
Executes a generated parser on an input file and prints the result to stdout.
*/
var fs = require("fs");
var path = require("path");
var spawnSync = require("child_process").spawnSync;

// Let us load the parser given as first argument
var parserFile = process.argv[2];
if (!parserFile) {
    console.error("Usage: node examples/execute.js <parser-file> <input-file>");
    process.exit(1);
}
var parserPath = path.resolve(parserFile);
if (!fs.existsSync(parserPath)) {
    console.error("Parser file does not exist:", parserPath);
    process.exit(1);
}
var parser = require(parserPath);

// Let us load the input file given as second argument
var root = path.resolve(__dirname, "..");
var inputFile = process.argv[3];
if (!inputFile) {
    console.error("Usage: node examples/execute.js <input-file>");
    process.exit(1);
}

var inputPath = path.resolve(inputFile);
if (!fs.existsSync(inputPath)) {
    console.error("Input file does not exist:", inputPath);
    process.exit(1);
}
var input = fs.readFileSync(inputPath, "utf8");

// Execute the parser on the input and print the result to stdout
try {
    var result = parser.parse(input);
    console.log(result);
} catch (error) {
    console.error(error.message);
    process.exit(1);
}