// ./examples/use-calculator.mjs
// ./lib/cli.js -m es6 ./examples/calculator.jison -o examples/calculator.mjs

import { parser } from './calculator.mjs';

const input = process.argv[2] || '2 + 3 * 4';
parser.parse(input); // The calculator grammar prints 14 and returns 14.