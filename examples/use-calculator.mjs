// ./examples/use-calculator.mjs
// ./lib/cli.js -m es6 ./examples/calculator.jison -o examples/calculator.mjs

import { parser } from './calculator.mjs';

parser.parse('2 + 3 * 4'); // The calculator grammar prints 14 and returns 14.