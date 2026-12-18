const generated = require("./calculator.cjs");

const input = process.argv[2] || "2 + 3 * 4";

if (require.main === module) {
    const result = generated.parse(input);
    console.log(result);
}
