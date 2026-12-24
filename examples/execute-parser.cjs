#!/usr/bin/env node
/*
Executes a generated parser provided as a first argument on an input file 
provided as a second argument and prints the result to stdout. 
If no input file is provided, it reads from stdin.
If the input file does not exist, it interprets the second argument as an input string for the parser.
Usage: node examples/execute-parser.cjs <parser-file> <input-file|string>
*/
var fs = require("fs");
var path = require("path");
var spawnSync = require("child_process").spawnSync;

// Let us load the parser given as first argument
var parserFile = process.argv[2];
if (!parserFile) {
    console.error("Usage: node examples/execute-parser.cjs <parser-file> [input-file]");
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
var input;
var inputFile = process.argv[3];
if (!inputFile) { // If no input file is provided, read from stdin
    console.error("No input file provided. Reading from stdin.. (press CTRL+D to end input)");
    input = fs.readFileSync("/dev/stdin", "utf8");
} else {
    var inputPath = path.resolve(inputFile);
    if (!fs.existsSync(inputPath)) {
        console.error(`Input file does not exist: ${inputPath}. Interpreting second argument ${process.argv[3]} as input string`);
        input = process.argv[3];
    }
    else {
        input = fs.readFileSync(inputPath, "utf8");
    }
}

// Execute the parser on the input and print the result to stdout
try {
    var result = parser.parse(input);
    // if result is a string or a number, print it to stdout
    if (typeof result === "string" || typeof result === "number") {
        console.log(result);
    } else {
        console.log(JSON.stringify(result, null, 2));
    }
} catch (error) {
    console.error(error.message);
    process.exit(1);
}