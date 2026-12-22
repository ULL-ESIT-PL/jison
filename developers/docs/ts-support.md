# Plan de soporte TypeScript para Jison

## Objetivo y alcance

Facilitar el uso de `@ull-esit-pl/jison` desde TypeScript mediante:

1. **Declaraciones de la API del paquete**: describir la creación de parsers y
   generadores sin modificar su comportamiento JavaScript.
2. **Declaraciones de parsers generados**: producirlas opcionalmente junto al
   JavaScript CommonJS o ESM, tanto desde la CLI como desde la API.

Las dos entregas pueden realizarse por separado. El objetivo no exige
reescribir Jison en TypeScript, generar archivos `.ts` ejecutables ni inferir
automáticamente tipos de acciones semánticas arbitrarias. La generación de
tipos para AMD e IIFE queda fuera de la primera versión.

## Punto de partida

- [`lib/jison.js`](../../lib/jison.js) exporta la API del paquete en
  CommonJS, incluyendo `Parser`, `Generator` y constructores de generadores.
  La CLI está en [`lib/cli.js`](../../lib/cli.js). Antes de fijar sus tipos
  hay que distinguir las API públicas de los detalles internos.
- La CLI usa `-m`/`--module-type` para el formato del parser: CommonJS por
  defecto, `es6`/`esm`, `amd` y `js`. A diferencia de `jison-lex`, `-t`
  activa el modo de depuración; no debe reutilizarse para el formato.
- Un módulo CommonJS generado exporta `parser`, `Parser`, `parse` y `main`.
  Un módulo ESM generado exporta **solo `parser`**; el objeto incluye
  `parser.Parser`. Sus declaraciones deben describir exactamente esos
  contratos, no los exports de un lexer.
- La gramática puede incorporar un lexer o el consumidor puede asignar uno
  externo. `parse` acepta parámetros adicionales definidos por
  `parseParams`; el resultado, `yy`, las acciones, las localizaciones y la
  recuperación de errores dependen de la gramática y del código del usuario.
- [`tests/README.md`](../../tests/README.md) describe la suite actual y
  [`tests/parser/generator.js`](../../tests/parser/generator.js) ya contiene
  pruebas de importación ESM real, lexer externo y `moduleInclude`.
  La [CI](../../.github/workflows/test.yml) prueba Node 20, 22 y 24 e instala
  desde GitHub Packages. Conviene registrar una nueva línea base antes de
  comenzar, sin dar por inmutable el número de pruebas.
- [`package.json`](../../package.json) declara `@ull-esit-pl/jison-lex`
  `^0.4.1`, versión con soporte TypeScript publicada en GitHub Packages.
  La actualización y su validación se detallan en la fase 1.

## Aprendizajes de jison-lex

El [plan de jison-lex](../../../jison-lex/developers/docs/ts-support.md)
estableció declaraciones para su API y generación opcional de archivos
autónomos mediante `--types`, con pruebas de consumidores reales. Son una
referencia útil, no una especificación idéntica para Jison:

- Mantener la generación existente y sus valores de retorno sin cambios por
  defecto; no introducir dependencias de ejecución de TypeScript.
- Comprobar la resolución real de módulos y del paquete publicado, no solo el
  texto de las declaraciones.
- No prometer inferencia del resultado de `parse` o de los valores de `yy` a
  partir de acciones JavaScript. Priorizar tipos conservadores.
- Estudiar la interoperabilidad con `jison-lex` 0.4.1, pero no importar sin
  más su `LexerCore`: un lexer externo puede implementar solo el contrato
  mínimo que Jison necesita y los parsers generados pueden ser autónomos.

## Fase 1. Línea base y contrato

- Ejecutar `npm test` con las dependencias actuales y registrar el resultado,
  versiones de Node y origen de `jison-lex`; comprobar la CI existente.
- Actualizar `@ull-esit-pl/jison-lex` a `^0.4.1` en el manifiesto y el
  lockfile. Revisar los cambios entre 0.3.x y 0.4.x y ejecutar de nuevo las
  pruebas de integración, incluida la generación y ejecución de parsers con
  lexer incorporado y externo.
- Comprobar `npm ci` con la versión publicada en GitHub Packages y confirmar
  que la CI pasa con la dependencia actualizada. Registrar los resultados
  antes y después; distinguir las comprobaciones locales de la CI remota.
- Inventariar y probar las formas de uso de `Parser`, `Generator`, sus
  opciones y los generadores LR. Revisar la interfaz y el alcance real de LL
  antes de prometer sus métodos de generación.
- Precisar las diferencias entre el parser creado por la API y el generado:
  métodos adicionales de generación, constructor `Parser`, `yy`, lexer
  incorporado u opcional, parámetros de `parse`, errores y recuperación.
  Documentar lo que se inicializa de manera condicional.
- Reunir casos representativos: resultado de acciones semánticas, ausencia de
  `return` explícito, `yy` compartido, `parseParams`, localizaciones,
  `parseError`, lexer incorporado y externo, `moduleInclude` y precedencia.
  Usar las gramáticas y pruebas existentes cuando sea posible.
- Proponer TypeScript **5.0** como mínimo, como en `jison-lex`, y comprobar
  tanto ese mínimo como una versión actual con `NodeNext` y `bundler`.
  Confirmar esta compatibilidad con pruebas antes de declararla soportada.

### Resultado: actualización y línea base

- Antes de actualizar, `npm test` con `jison-lex` 0.3.14 pasó **100 pruebas**
  en cada una de estas versiones: Node 20.19.0, 22.13.0, 24.0.0 y 24.24.0.
  La CI de la rama estaba en verde antes de estos cambios.
- Se han comparado los paquetes **publicados** 0.3.14 y 0.4.1. En `index.js`,
  la versión nueva añade `generateTypes` y reorganiza la construcción de los
  módulos generados mediante una función compartida. También añade archivos
  de tipos y metadatos `exports`/`types`; sus requisitos de Node coinciden
  ahora con los declarados por Jison. La comparación no demuestra por sí sola
  que todos los usos sean compatibles.
- [`package.json`](../../package.json) y
  [`package-lock.json`](../../package-lock.json) usan ahora `^0.4.1` y fijan
  0.4.1 desde GitHub Packages en el lockfile. Tras la actualización, las
  mismas **100 pruebas** pasan en cada una de las cuatro versiones de Node.
  Incluyen parsers generados con lexer incorporado y externo.
- Con Node 24.24.0 se ejecutó además `npm ci` en una copia aislada, usando la
  configuración de registro del proyecto, y pasaron las 100 pruebas con la
  dependencia 0.4.1 instalada. El usuario ha confirmado que la CI de Jison
  con estos cambios, así como la de `jison-lex`, está en verde.

### Resultado: contrato observado para las declaraciones

| Aspecto | Comportamiento que deberá reflejarse |
| --- | --- |
| Paquete | `require` devuelve el objeto Jison, que también se expone como `Jison`, con `Parser`, `Generator`, constructores de generadores, `version` y `print`. |
| Gramática y opciones | Se aceptan gramáticas como objetos o texto; entre sus campos están `bnf`, `tokens`, `operators`, `lex`, `parseParams`, `actionInclude`, `moduleInclude` y `options`. Las opciones explícitas pueden complementar o sobreescribir las de la gramática. Hay que tipar las formas admitidas sin confundirlas con la gramática léxica. |
| Generadores | `Generator` selecciona `lr0`, `slr`, `lalr`, `lr` o `ll`; para LR existen `generate`, `createParser` y métodos de generación por formato. En LL se construyen tablas, pero `generate` no existe y `createParser()` lanza `Calling abstract method.`; no se debe presentar LL como generador de parsers funcional. |
| Parser de la API | `new Jison.Parser(grammar, options)` crea un parser mediante el generador. El resultado de `createParser()` añade los métodos `generate*` para regenerar código y puede recibir un lexer externo en `parser.lexer`. |
| Parsers generados | CommonJS exporta `parser`, `Parser`, `parse` y `main`; ESM exporta `parser`, cuyo campo `Parser` permite crear otra instancia. Los objetos generados no deben confundirse con el parser de la API que añade métodos de generación. |
| Lexer | Puede proceder de `grammar.lex` o asignarse después. La prueba de lexer mínimo usa `setInput` y `lex` sin propiedades de localización; el parser admite que no exista `yylloc` ni `showPosition`. No debe exigirse que todo lexer externo implemente la API completa de `jison-lex`. |
| Resultado | Una acción puede devolver valores arbitrarios, incluidos `null` o números. Sin retorno explícito, la aceptación devuelve `true`; `YYACCEPT` y `YYABORT` devuelven `true` y `false`. El tipo predeterminado de `parse` debe ser conservador. |
| Contexto y parámetros | `parser.yy` proporciona el contexto inicial; `parse` copia sus propiedades a un contexto compartido con lexer y acciones, y añade `yy.parser` y `yy.lexer`. `parseParams` permite argumentos adicionales cuyo significado depende de la gramática. |
| Localizaciones y errores | El parser usa la localización del lexer cuando existe. `parser.yy.parseError` puede reemplazar el tratamiento de errores; el hash sintáctico incluye, entre otros, `text`, `token`, `line`, `loc`, `expected` y `recoverable`. Las acciones y errores personalizados pueden cambiar el resultado o lanzar excepciones. |
| Código incluido | `actionInclude` y `moduleInclude` permiten incorporar código del usuario; sus propiedades, exports y tipos no pueden inferirse de forma general. |

Los casos existentes en [`api.js`](../../tests/parser/api.js),
[`actions.js`](../../tests/parser/actions.js),
[`generator.js`](../../tests/parser/generator.js),
[`errorlab.js`](../../tests/parser/errorlab.js) y
[`precedence.js`](../../tests/parser/precedence.js) sirven de ejemplos para
las fases posteriores. Al terminar la fase 1, TypeScript 5.0 era una
propuesta provisional; las pruebas realizadas después se recogen en el
resultado de la fase 2.

## Fase 2. Declaraciones de la API de Jison

- Describir el export CommonJS real, los constructores y métodos públicos
  comprobados, las formas de gramática y sus opciones, sin exigir un módulo
  ESM de ejecución nuevo. Comprobar qué importaciones CommonJS y ESM
  funcionan realmente en Node y TypeScript.
- Modelar el resultado de `parse` como `unknown` por defecto. Investigar
  genéricos explícitos para resultado, `yy` y parámetros adicionales, sin
  asegurar que las acciones cumplen esos tipos. Considerar correctamente los
  retornos de aceptación y aborto y los errores, según el comportamiento
  observado; no suponer que toda gramática devuelve un AST.
- Definir una interfaz estructural para el lexer externo compatible con el
  contrato real, incluyendo los campos opcionales, tokens, localizaciones y
  estados pertinentes. Probar un lexer mínimo y uno de `jison-lex`, sin
  obligar innecesariamente a usar esa implementación concreta.
- Añadir metadatos de tipos en el paquete sin romper `require`, la CLI ni
  subrutas actualmente utilizadas. Comprobar `npm pack` y una instalación del
  tarball, incluida la presencia de todos los archivos de declaraciones.
- Partir de `jison-lex` `^0.4.1`, una vez validada la actualización de la
  fase 1. Reutilizar sus tipos cuando el contrato coincida, manteniendo la
  compatibilidad estructural con lexers externos de otras implementaciones.

### Avance de la fase 2

- [`lib/jison.d.ts`](../../lib/jison.d.ts) describe la API CommonJS y el
  paquete la anuncia mediante `types`, sin añadir `exports` ni alterar la CLI
  o las subrutas. Se reutilizan tipos de gramática y lexer de `jison-lex` en
  los campos compatibles; el lexer externo solo requiere `setInput` y `lex`.
- `parse` devuelve `unknown` por defecto. Los parámetros genéricos permiten
  declarar el resultado de las acciones, `yy` y los argumentos adicionales;
  son responsabilidad del consumidor y el resultado incluye `boolean` por
  los caminos de aceptación y aborto. LL se distingue de los generadores LR
  cuando se conoce el tipo, y no declara métodos de generación inexistentes.
- El import ESM de Node debe usar el **default**: `Parser` y `Generator` no
  son exports nombrados detectados por Node, aunque TypeScript pueda aceptar
  esa sintaxis. CommonJS usa `require` o `import = require`.
- `npm run test:types` empaqueta e instala el tarball, verifica su contenido,
  compila consumidores NodeNext y bundler con TypeScript 5.0.4 y 7.0.2, y
  comprueba imports, lexers, API y CLI en ejecución. Esta prueba pasa con
  Node 20.19.0, 22.13.0 y 24.24.0; con Node 24.24.0 también pasa la suite
  existente de 100 pruebas. Las pruebas de tipos aún no están integradas en
  `npm test` ni en CI; eso corresponde a la fase 4.
- La revisión detectó las discrepancias descritas a continuación:

    - **Errores léxicos:** `ParseErrorHash` distingue los hashes léxicos de los
      sintácticos mediante `token`. El léxico tiene `token: null` y no incluye
      `expected` ni `recoverable`; el sintáctico incluye `expected`, pero puede
      omitir `recoverable` cuando no hay reglas de recuperación. Se prueban las
      dos clases y los parsers con y sin recuperación.
    - **Contexto del lexer:** `setInput` acepta `Partial<YY>` y se comprueba
      que no se asignen lexers que requieran un contexto completo. Un lexer de
      `jison-lex` con contexto explícito puede usar `Partial<YY>`; también se
      prueban un lexer mínimo y uno de `jison-lex` sin contexto explícito.
    - **Gramáticas y generadores:** se documenta y prueba
      `satisfies Jison.Grammar`, que tipa las tuplas conservando las opciones concretas.
      Una variable sin anotación puede seguir infiriendo `string[][]`: no se
      han ampliado las tuplas a arrays arbitrarios que también admitirían reglas
      inválidas. Una variable anotada como `Jison.Grammar` puede contener LL;
      se conserva la unión segura y se prueban la guarda `"generate" in ...` y
      la selección explícita de LR cuando se desea sobrescribir las opciones.
    - **API del generador:** `nullable` está declarado para LR y LL, y `table`
      refleja la forma específica de cada uno. Se comprueban en tipos y en
      ejecución. 
  - se han ajustado las declaraciones y ampliado las pruebas de consumidor. Las gramáticas en variables siguen necesitando `satisfies Jison.Grammar`; está documentado. Pasan las 100 pruebas existentes y las de tipos en Node 20, 22 y 24. CI pendiente de push

Las pruebas de tipos siguen pendientes de integración en CI, prevista para
la fase 4; una ejecución verde de la CI actual no las valida.

## Fase 3. Declaraciones opcionales de parsers generados

- Propuesta inicial: `--types` independiente de `-m`, como en `jison-lex`.
  Exigir `-o` cuando se soliciten declaraciones, admitir entrada por stdin
  escribiendo ambos archivos y mantener intacto el comportamiento actual sin
  `--types`. Confirmar cómo aplicar el lexer externo de la CLI en cada caso.
- Diseñar una API programática que devuelva las declaraciones como cadena,
  para generadores y, si procede, parsers creados por la API. No cambiar el
  retorno de `generate()` ni inferir el formato a partir del nombre de archivo.
  Especificar cómo se combina la opción explícita con las opciones de la
  gramática y con métodos de generación específicos.
- Emitir declaraciones autónomas, sin dependencia obligatoria de Jison o
  `jison-lex` en el proyecto consumidor. Si se comparte una definición de
  lexer, comprobar antes que representa también lexers externos mínimos.
  Los campos y exports añadidos por `moduleInclude` no se pueden inferir.
- Reflejar los exports efectivos de cada formato: en CommonJS, `parser`,
  `Parser`, `parse` y `main`; en ESM, `parser`, incluido su constructor como
  propiedad. Verificar los tipos y el comportamiento de `main` sin asumir
  que coincide con `parse`.
- Acordar cómo personalizar resultado, `yy` y `parseParams` en declaraciones
  generadas, y cómo reconocer un lexer asignable opcional. Por defecto usar
  tipos seguros; cualquier afirmación más precisa es responsabilidad del
  usuario. No exigir `@types/node` en los consumidores salvo necesidad real.
- Admitir inicialmente solo CommonJS y ESM para `--types`. Si se solicitan
  tipos para otros formatos, nombres inválidos o extensiones incompatibles,
  informar claramente antes de escribir archivos. No alterar la generación
  previa sin tipos.

### Extensiones de salida

| JavaScript | Declaración contigua |
| --- | --- |
| `parser.mjs` | `parser.d.mts` |
| `parser.cjs` | `parser.d.cts` |
| `parser.js` | `parser.d.ts` |

Para `.js`, el `type` del `package.json` más cercano afecta a la interpretación
en Node y TypeScript. Definir y probar la validación del contexto, incluidos
paquetes sin `type`, sin confundir la extensión con el formato seleccionado.
Considerar explícitamente posibles fallos de escritura de ambos archivos y
evitar presentar una generación parcial como éxito.

### Pausa del Miércoles 16/12/2026 a las 11:05

La fase 3 queda implementada provisionalmente y pendiente de revisión antes
de darla por terminada. Los detalles de la implementación están en el
apartado siguiente.

- Con Node 24.24.0, `npm test` pasa **102 pruebas** y `npm run test:types`
  pasa con TypeScript 5.0.4 y 7.0.2, tanto en NodeNext como en bundler.
  Esta última prueba también pasa con Node 20.19.0 y 22.13.0 e incluye
  parsers generados en un directorio independiente.
- **Importante:** el commit `27a351e` no incluye todavía
  [`lib/parser-types.js`](../../lib/parser-types.js) ni los cuatro archivos
  nuevos de consumidores `generated*` en [`tests/types/`](../../tests/types/).
  Deben añadirse al siguiente commit junto con esta actualización del plan:
  sin `lib/parser-types.js`, una copia limpia de ese commit no puede cargar
  la API de Jison. Las pruebas anteriores se ejecutaron con todos esos
  archivos presentes localmente.
- Al retomar, revisar la implementación y sus límites, confirmar que todos
  los archivos nuevos estén incluidos y verificar la CI del commit completo.
  La integración de `test:types` en CI corresponde a la fase 4.

### Avance de la fase 3

- Los generadores LR y los parsers creados por la API ofrecen
  `generateTypes(moduleType?)`. La opción explícita tiene prioridad; sin
  ella se usa `options.moduleType`, o CommonJS por defecto. Los métodos
  específicos como `generateESModule()` no cambian esa opción: hay que
  pasar el formato correspondiente a `generateTypes`. Se rechazan AMD e IIFE.
- La CLI admite `--types` con `-o`, también con stdin y un lexer externo
  mediante `- lexer.l`. El formato sigue las opciones efectivas de la
  gramática y la CLI; el nombre del archivo no lo selecciona. Se validan el
  formato, el nombre del módulo y la extensión antes de escribir.
- `.mjs` y `.cjs` producen `.d.mts` y `.d.cts`. Para `.js`, se usa el
  `type` del `package.json` más cercano; si falta el campo o el paquete, se
  exige CommonJS, de acuerdo con la resolución de declaraciones NodeNext.
  Los fallos de escritura se notifican y advierten de resultados parciales;
  no se promete revertir archivos existentes.
- Las declaraciones son autónomas. Exportan el tipo genérico `Parser` para
  personalizar mediante una afirmación explícita resultado, `yy` y
  parámetros; por defecto `parse` devuelve `unknown`. ESM solo exporta
  `parser` en ejecución y CommonJS exporta también `Parser`, `parse` y
  `main`. No se infieren acciones, `moduleInclude` ni un `moduleMain`
  personalizado.
- Se han añadido pruebas de generación, CLI, validación de extensiones y
  errores de escritura, además de consumidores autónomos CommonJS y ESM
  que comprueban tipos y ejecución. La integración de estas pruebas en CI
  sigue pendiente en la fase 4.

### Retomando el jueves 17/12/2026 a las 11:45

Se hace una revisión y se detectan dos puntos antes de dar por terminada la fase 3:

1. La [CLI](../../lib/cli.js) acepta nombres como `exports.cjs` u `Object.cjs`, pero generan parsers CommonJS que fallan.
2. Los tipos del lexer rechazan algunos lexers externos válidos si sus `options` no incluyen `ranges`. También afecta a la API de Jison.

No he modificado archivos. `test:types` aún no se ejecuta en CI.

**Actualización del punto 1:** la CLI usa el identificador interno `parser`
al generar CommonJS con `--types`, independientemente del nombre del
archivo. Se prueban las exportaciones, `parse`, `main`, la ejecución
directa y los nombres que colisionaban con variables globales. La salida
sin `--types` y la API programática conservan su comportamiento. El código
de las acciones, `moduleInclude` y `moduleMain` no debe depender del
identificador derivado del archivo.

**Actualización del punto 2:** las declaraciones de la API y las autónomas
aceptan opciones de lexers externos con propiedades arbitrarias, tanto en
literales como en interfaces nombradas, sin exigir `ranges`. Si se declara,
`ranges` sigue siendo un booleano opcional y se puede consultar directamente.
Se comprueban también los lexers sin opciones, los de `jison-lex`, el
contexto `yy` parcial y la ejecución con y sin `ranges`.
Validación: `npm test` (102 pruebas) con Node 24 y `npm run test:types`
con Node 20, 22 y 24; en cada versión se compila con TypeScript 5.0.4 y
7.0.2. La ejecución de `test:types` en CI sigue pendiente para la fase 4.

### Pausa del jueves 17/12/2026 a las 12:05

Mañana fase 4: integración de pruebas de consumidores y CI

## Fase 4. Pruebas de consumidores y CI

- Añadir TypeScript solo como dependencia de desarrollo cuando se implementen
  las pruebas. Compilar con `tsc --noEmit` usando el mínimo y una versión
  actual, en modos NodeNext y bundler.
- Crear consumidores `.mts` y `.cts` para la API del paquete y para parsers
  `.mjs`, `.cjs` y `.js` en contextos adecuados. Incluir pruebas negativas de
  exports, parámetros y tipos; verificar el resultado conservador por defecto.
- Probar en ejecución los archivos generados por CLI y API, sus exports y
  constructor, `parse`, `yy`, `parseParams`, errores, recuperación y lexer
  incorporado o externo. Comparar resultados y comportamiento con los tipos.
- Instalar el tarball de Jison con `npm pack` en un proyecto consumidor y
  comprobar tanto `require` como `import`. Compilar y ejecutar parsers con
  declaraciones en otro proyecto **sin Jison instalado** para verificar que
  son autónomos. Conservar todas las pruebas existentes.
- Integrar las pruebas en la CI existente y conservar la autenticación para
  GitHub Packages. Ejecutar Node 20.19.0, 22.13.0 y 24.0.0, además de las
  ramas recientes ya incluidas; valorar versiones posteriores cubiertas por
  `engines`. Registrar versiones y resultados reales, sin afirmar que una
  ejecución local sustituye a la CI remota.

### Avance de la fase 4

Se ha integrado `npm run test:types` en el workflow de GitHub Actions de Jison.
El paso se ejecutará en todas las entradas de la matriz existente, que ya
conserva la autenticación de GitHub Packages.

La instalación temporal del tarball usa el paquete de `jison-lex` ya instalado
por `npm ci` y empaquetado localmente. Así el consumidor no vuelve a consultar
el registro privado durante `test:types`. El workflow conserva
`NODE_AUTH_TOKEN` para instalar las dependencias iniciales.

Validación local realizada con Node 20.19.0, 22.13.0 y 24.0.0: el runner de
tipos pasa en las tres versiones. Con Node 24.0.0 también pasan las 102
pruebas existentes y el runner de tipos. Estos resultados son locales y no
confirman por sí solos el resultado de la CI remota.

## Fase 5. Documentación, ejemplos y entrega

- Documentar instalación desde GitHub Packages, API CommonJS y consumo desde
  ESM, `--types`, uso programático, extensiones y limitaciones de inferencia.
- Añadir ejemplos completos y ejecutables de parsers CommonJS y ESM, con
  lexers incorporado y externo cuando corresponda, y comprobarlos también
  desde un proyecto consumidor independiente.
- Revisar versión, compatibilidad y notas de publicación. La mezcla de la
  rama y la publicación de Jison son decisiones separadas; no se consideran
  realizadas por este plan.

### Avance de la fase 5

El README principal documenta instalación desde GitHub Packages, API CommonJS,
consumo ESM, generación y consumo de declaraciones TypeScript, y las
limitaciones conservadoras de inferencia.

Los ejemplos incluyen scripts ejecutables para parsers ESM y CommonJS de la
calculadora. El directorio de ejemplos explica cómo generar ambos formatos y
cómo añadir las declaraciones autónomas con `--types`.

Los parsers CommonJS generados pueden leer entrada desde stdin con el nombre
de fichero `-`, sin cambiar el uso actual cuando no se proporciona ningún
argumento.

La revisión de entrega conserva la versión `0.8.0` y los rangos de Node
declarados por el paquete. No se publica ni se mezcla una rama en este cambio;
esas operaciones requieren una decisión separada.

## Criterios de aceptación

- Un consumidor TypeScript puede usar la API instalada sin escribir sus
  propias declaraciones y sin cambiar el comportamiento JavaScript existente.
- Los parsers CommonJS y ESM generados pueden acompañarse opcionalmente de
  declaraciones autónomas que se resuelven y reflejan sus exports reales.
- Los tipos conservadores admiten acciones y lexers externos válidos; las
  personalizaciones explícitas no se presentan como inferencia automática.
- Las pruebas existentes y las nuevas pruebas de compilación y ejecución pasan
  en las versiones de Node y TypeScript acordadas, tanto localmente como en CI.