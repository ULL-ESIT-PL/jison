# Pruebas de Jison

## Ejecutar la suite

Desde la raíz del proyecto `jison`, con las dependencias de desarrollo
instaladas:

```sh
npm test
```

Las declaraciones de la API se comprueban por separado:

```sh
npm run test:types
```

Este comando empaqueta e instala Jison en un directorio temporal, compila
consumidores CommonJS y ESM con TypeScript 5.0.4 y la versión instalada de
TypeScript 7, y comprueba la API y la CLI en ejecución. También genera parsers
y declaraciones en otro directorio sin dependencias de Jison, y los compila
y ejecuta como consumidor independiente. La instalación requiere acceso a
GitHub Packages para resolver `jison-lex`. Esta prueba aún no forma parte de
`npm test` ni de la CI.

`npm test` ejecuta `node tests/all-tests.js`, según el script `test` de
[`package.json`](../package.json). También se puede ejecutar directamente:

```sh
# Desde la raíz de jison:
node tests/all-tests.js

# O, estando en el directorio tests:
node all-tests.js
```

La suite se ha comprobado con Node.js **v20.19.0, v22.13.0, v24.0.0 y
v24.24.0**. Con `nvm`, si Node 24 está instalado, se puede seleccionar con
`nvm use 24`. Para instalar las dependencias, sigue las instrucciones de
configuración del registro de paquetes del [README principal](../README.md)
y ejecuta `npm install` desde la raíz del proyecto.

## Integración continua

La acción de [pruebas](../.github/workflows/test.yml) ejecuta `npm ci` y
`npm test` en cada push y pull request, con las versiones mínimas compatibles
de Node 20, 22 y 24 y las versiones más recientes de esas ramas. Comprueba
Jison con la versión publicada de `@ull-esit-pl/jison-lex`, no con una copia
local ni con la suite propia de ese paquete.

El lockfile descarga `jison-lex` desde GitHub Packages. La acción usa
`GITHUB_TOKEN` con permiso `packages: read`; el paquete debe permitir el
acceso al repositorio de Jison. Si la instalación devuelve un error de acceso,
revisa los permisos del paquete y del token en GitHub.

## ¿Qué se ejecuta realmente?

[`all-tests.js`](all-tests.js) carga
[`parser/parser-tests.js`](parser/parser-tests.js), que registra estos
grupos:

| Grupo | Archivo | Qué comprueba |
| --- | --- | --- |
| `testAPI` | [`api.js`](parser/api.js) | API del parser, opciones, estado y localizaciones. |
| `testLR0`, `testSLR`, `testLALR`, `testLR1` | [`lr0.js`](parser/lr0.js), [`slr.js`](parser/slr.js), [`lalr.js`](parser/lalr.js), [`lr1.js`](parser/lr1.js) | Construcción y comportamiento de los distintos generadores LR. |
| `testAST` | [`actions.js`](parser/actions.js) | Acciones semánticas, valores y construcción de AST. |
| `testTables` | [`tables.js`](parser/tables.js) | Tablas de análisis y conflictos. |
| `testPrecedence` | [`precedence.js`](parser/precedence.js) | Precedencia y asociatividad. |
| `testGenerator` | [`generator.js`](parser/generator.js) | Generación de parsers CommonJS, AMD, IIFE y ESM, y formatos de la CLI. |
| `testErrorLab` | [`errorlab.js`](parser/errorlab.js) | Errores sintácticos y recuperación. |

Por tanto, `npm test` ejecuta **los grupos registrados** en ese archivo, no
descubre automáticamente todos los archivos del proyecto. En particular:

- [`performance.js`](performance.js) no está registrado; actualmente
  construye un parser y contiene un TODO sobre pruebas reales de rendimiento.
- [`setup.js`](setup.js) proporciona imports compartidos; no es una suite.
- Las suites de otros paquetes, como `jison-lex`, se ejecutan por separado en
  sus propios proyectos.
- Las pruebas comentadas, por ejemplo en [`precedence.js`](parser/precedence.js),
  no se ejecutan.

El ejecutor es la dependencia de desarrollo `test`. Recorre las propiedades
exportadas cuyos nombres comienzan por `test`, incluyendo grupos anidados.
El resumen indica cuántas pruebas han pasado o fallado; el número puede
cambiar al modificar la suite.

## Ejecutar un grupo o una prueba

Desde la raíz de `jison`, para ejecutar solo el grupo de generación:

```sh
node -e 'require("test").run(require("./tests/parser/generator"))'
```

Sustituye `generator` por otro archivo de la tabla para ejecutar ese grupo. Por ejemplo:

```sh 
node -e 'require("test").run(require("./tests/parser/lalr"))'
```

Ejecutar directamente `node tests/parser/generator.js` **no** lanza sus
pruebas: ese archivo exporta las funciones, pero no invoca el ejecutor.
Para ejecutar todos los grupos del parser directamente, también funciona:

```sh
node tests/parser/parser-tests.js
```

Para una única prueba, usa su nombre de exportación exacto:

```sh
node -e 'const t = require("./tests/parser/generator"); require("test").run({ "test ES module generator": t["test ES module generator"] });'
```

## Añadir pruebas e interpretar resultados

Añade una función exportada con un nombre que comience por `test` y sea
único dentro de su archivo. Por ejemplo:

```js
var assert = require("assert");

exports["test example"] = function () {
    assert.strictEqual(1 + 1, 2);
};
```

Si creas un archivo de pruebas nuevo, impórtalo con un nombre que comience
por `test` en [`parser/parser-tests.js`](parser/parser-tests.js), o regístralo
en [`all-tests.js`](all-tests.js) si pertenece a otro grupo.

El resumen muestra `Passed`, `Failed` y `Errors`; una prueba fallida o un
error hace que el ejecutor termine con código distinto de cero. Algunos
tests generan intencionadamente gramáticas con conflictos o entradas
inválidas y pueden imprimir mensajes de conflicto o de error aunque pasen:
consulta siempre el resumen y el código de salida.

Las pruebas ESM de `generator.js` escriben módulos `.mjs` en directorios
temporales, los importan con Node y comprueban su comportamiento; no se
limitan a evaluar cadenas. También se mantienen las pruebas de los formatos
CommonJS, AMD e IIFE.