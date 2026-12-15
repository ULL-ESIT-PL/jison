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
  `^0.3.14`. Ese rango **no incluye 0.4.1**, que aporta soporte TypeScript y
  está publicada en GitHub Packages. Se ha decidido actualizar la dependencia
  antes de implementar los tipos de Jison.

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

## Fase 5. Documentación, ejemplos y entrega

- Documentar instalación desde GitHub Packages, API CommonJS y consumo desde
  ESM, `--types`, uso programático, extensiones y limitaciones de inferencia.
- Añadir ejemplos completos y ejecutables de parsers CommonJS y ESM, con
  lexers incorporado y externo cuando corresponda, y comprobarlos también
  desde un proyecto consumidor independiente.
- Revisar versión, compatibilidad y notas de publicación. La mezcla de la
  rama y la publicación de Jison son decisiones separadas; no se consideran
  realizadas por este plan.

## Criterios de aceptación

- Un consumidor TypeScript puede usar la API instalada sin escribir sus
  propias declaraciones y sin cambiar el comportamiento JavaScript existente.
- Los parsers CommonJS y ESM generados pueden acompañarse opcionalmente de
  declaraciones autónomas que se resuelven y reflejan sus exports reales.
- Los tipos conservadores admiten acciones y lexers externos válidos; las
  personalizaciones explícitas no se presentan como inferencia automática.
- Las pruebas existentes y las nuevas pruebas de compilación y ejecución pasan
  en las versiones de Node y TypeScript acordadas, tanto localmente como en CI.