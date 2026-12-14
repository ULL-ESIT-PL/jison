# Plan: migrar de Esprima a Espree y actualizar Escodegen

## Objetivo y alcance

Sustituir la dependencia directa `esprima` por `espree` en Jison, actualizar
Escodegen y conservar el comportamiento de los parsers generados. Cambiar
también el nombre de la variable y las referencias pertinentes de
`esprima` a `espree`.

Espree **no es simplemente una nueva versión de Esprima**: comenzó como
una bifurcación y ahora se basa en Acorn. Ofrece una API y un AST similares
a los de Esprima, pero la compatibilidad debe verificarse. Véase la
[documentación de Espree](https://github.com/eslint/js/tree/main/packages/espree).

Esta tarea afecta al código interno del generador Jison. No convierte el
paquete a ESM ni cambia por sí sola el tratamiento de las acciones
semánticas de las gramáticas de Jison o Jison Lex.

## Situación actual

Antes de la migración, la situación era la siguiente:

En [`lib/jison.js`](../../lib/jison.js):

- `addTokenStack()` analiza con Esprima el código de `parser.parse` y el de
  `tokenStackLex`, localiza `_token_stack` con JSONSelect, sustituye ese
  fragmento y vuelve a generar código con Escodegen.
- `removeErrorRecovery()` analiza la misma función, localiza `_handle_error`
  y simplifica el código de recuperación cuando la gramática no lo necesita.
- Ambos métodos capturan errores y devuelven silenciosamente el código
  original. Esto puede ocultar un fallo de la transformación; en particular,
  una pila de tokens solicitada podría no llegar a activarse.
- Las acciones semánticas se construyen y transforman principalmente como
  texto en `buildProductions()`, no mediante Esprima. Jison Lex tampoco usa
  estas dependencias directamente.

`JSONSelect` interviene en las dos transformaciones, pero sustituirlo no es
un requisito de esta migración. Debe mantenerse compatible o tratarse por
separado si se demuestra que es necesario.

## Compatibilidad de Node

Antes de la migración, Jison declaraba `node >=16.0.0`. Según los metadatos
de npm consultados al preparar este plan:

| Dependencia | Versión | Node declarado |
| --- | --- | --- |
| Espree | 9.6.1 | `^12.22.0 || ^14.17.0 || >=16.0.0` |
| Espree | 10.4.0 | `^18.18.0 || ^20.9.0 || >=21.1.0` |
| Espree | 11.2.0 | `^20.19.0 || ^22.13.0 || >=24` |
| Escodegen | 2.1.0 | `>=6.0` |

**Decisión:** priorizar la actualización de Jison y evaluar Espree `^11.2.0`
y Escodegen `^2.1.0`, sin mantener el soporte para Node 16. Actualizar el
campo `engines.node` de Jison para que no declare como soportadas versiones
excluidas por Espree. Por ejemplo, con Espree 11.2.0, su rango declarado
es `^20.19.0 || ^22.13.0 || >=24`, no simplemente `>=20.19.0`.

Esto también deja fuera Node 23.10, que se había usado para las pruebas
anteriores: habrá que seleccionar una versión compatible, como Node 24, para
continuar la migración. Confirmar las versiones y los requisitos de npm al
implementarla; `engines` no sustituye a las pruebas.

## Plan de implementación

1. **Establecer una línea base.** Ejecutar `npm test` con las dependencias
   actuales. Identificar las pruebas de pila de tokens, recuperación de
   errores y formatos generados, incluyendo ESM.
2. **Proteger las transformaciones.** Añadir pruebas focalizadas que fallen
   si no se aplica `addTokenStack()` o si se altera incorrectamente
   `removeErrorRecovery()`. Comprobar tanto gramáticas con y sin recuperación
   como el funcionamiento real de los tokens apilados.
3. **Cambiar las dependencias y nombres.** Sustituir `esprima` por `espree`
   en `package.json`, actualizar `escodegen`, `engines.node` y el lockfile,
   y cambiar `require('esprima')` y sus llamadas por `espree`. Mantener
   CommonJS.
4. **Validar la transformación del AST.** Elegir explícitamente opciones de
   análisis compatibles con el código interno (`sourceType` y
   `ecmaVersion`) y comprobar la estructura que esperan JSONSelect y
   Escodegen. Verificar las dos transformaciones por separado y juntas;
   no asumir que dos AST similares son idénticos.
5. **Hacer visibles los fallos de transformación.** Eliminar el fallo
   silencioso o informar explícitamente de él según el comportamiento
   decidido para cada caso. Un fallo al activar `token-stack` no debe
   presentarse como éxito. Si se conserva un fallback para la simplificación
   opcional de recuperación, debe ser explícito y estar probado.
6. **Ejecutar pruebas y documentar.** Probar con Node 24 y, cuando estén
   disponibles, con las demás líneas de Node declaradas como compatibles,
   incluidos sus límites mínimos. Documentar el cambio de soporte de Node
   y revisar la dependencia instalada con
   `npm ls espree esprima escodegen`; una Esprima transitiva no implica
   necesariamente que Jison siga dependiendo directamente de ella.

### Resultado de los pasos 1 y 2

Con Node 23.10.0 y las dependencias originales (Esprima 1.1.1 y Escodegen
1.3.3), la línea base fue de 96 pruebas correctas. Se añadió una prueba
de los parsers CommonJS generados que combina pila de tokens activada o
desactivada con gramáticas con y sin recuperación de errores. Comprueba el
resultado del análisis, la recuperación o el error correspondiente, y que
el código de recuperación se omite cuando no se necesita. La suite ampliada
pasa con 97 pruebas.

También se comprobó que la prueba detecta por separado fallos simulados de
las dos transformaciones. Esta verificación es anterior al cambio de
dependencias; no demuestra todavía la compatibilidad con Espree ni Node 24.

### Resultado del paso 3

Se sustituyó la dependencia directa Esprima por Espree 11.2.0 y se
actualizó Escodegen a 2.1.0, junto con el rango de Node y el lockfile. Las
97 pruebas pasan con Node 24.24.0. Esprima 4.0.1 permanece como dependencia
transitiva de Escodegen.

### Resultado del paso 4

Se fijaron `ecmaVersion: 5` y `sourceType: 'script'` para analizar el código
interno del parser, que actualmente utiliza sintaxis ECMAScript 5. Esta
elección no restringe por sí misma la sintaxis de las acciones semánticas,
que no pasan por estas transformaciones.

La prueba del AST comprueba que JSONSelect encuentra las etiquetas esperadas,
que los nodos utilizados por las transformaciones conservan la estructura
necesaria y que Escodegen produce código que Espree puede volver a analizar.
La prueba funcional existente ejercita ambas transformaciones por separado,
juntas y sin aplicar. Con Node 24.24.0, la suite completa pasa con 98 pruebas.

### Resultado del paso 5

Las dos transformaciones `addTokenStack` y `removeErrorRecovery` dejan de devolver silenciosamente el código sin
transformar si ocurre un error. En su lugar, lanzan una excepción que
identifica la transformación y conserva el error original en `cause`.

```js 
function addTokenStack (fn) {
    var parseFn = fn;
    try {
        var ast = espree.parse(parseFn, parserParseOptions);
        var stackAst = espree.parse(String(tokenStackLex), parserParseOptions).body[0];
        stackAst.id.name = 'lex';

        var labeled = JSONSelect.match(':has(:root > .label > .name:val("_token_stack"))', ast);
        if (labeled.length !== 1 || labeled[0].body.type !== 'VariableDeclaration') {
            throw new Error('Expected one _token_stack label containing a variable declaration');
        }

        labeled[0].body = stackAst;

        return escodegen.generate(ast).replace(/_token_stack:\s?/,"").replace(/\\\\n/g,"\\n");
    } catch (e) {
        throw new Error('Failed to apply token stack transformation', { cause: e });
    }
}
```

También se comprueba que las etiquetas sean únicas y que los nodos esenciales
tengan la estructura esperada antes de modificarlos. Esto se aplica tanto
a la pila de tokens como a la simplificación opcional de recuperación.

Las pruebas simulan fallos de Espree, JSONSelect y Escodegen, así como una
estructura AST inesperada, y comprueban tanto la generación de código como
la creación del parser. Con Node 24.24.0, la suite completa pasa con 99 pruebas.

### Resultado del paso 6

Se ejecutó `npm test` con las dependencias instaladas en los límites mínimos
de las líneas de Node declaradas y con la versión de Node 24 ya utilizada:

| Node.js | Resultado |
| --- | --- |
| 20.19.0 | 99 pruebas pasadas, 0 fallidas, 0 errores |
| 22.13.0 | 99 pruebas pasadas, 0 fallidas, 0 errores |
| 24.0.0 | 99 pruebas pasadas, 0 fallidas, 0 errores |
| 24.24.0 | 99 pruebas pasadas, 0 fallidas, 0 errores |

No se han probado todas las versiones comprendidas en el rango declarado.
La comprobación utilizó las dependencias ya instaladas, no instalaciones
limpias independientes para cada versión de Node.

`npm ls espree esprima escodegen` muestra Espree 11.2.0 y Escodegen 2.1.0
como dependencias directas, con Esprima 4.0.1 como dependencia transitiva
de Escodegen. El [README principal](../../README.md) documenta el rango de
Node y los errores de transformación; la [guía de pruebas](../../tests/README.md)
recoge los comandos y las versiones comprobadas.

## Pruebas y criterios de aceptación

- `npm test` pasa con las versiones declaradas como compatibles que se
  hayan podido probar; registrar explícitamente cualquier versión no probada.
- La opción `token-stack` funciona al ejecutar el parser, también con varios
  tokens devueltos por el lexer, y los errores de transformación se detectan.
- Los parsers con y sin recuperación conservan su comportamiento, incluida
  la gestión de errores y la simplificación prevista.
- Los parsers CommonJS, AMD, IIFE y ESM siguen generándose y funcionando;
  las pruebas ESM deben importar un módulo real.
- Las acciones semánticas y localizaciones existentes no presentan
  regresiones. No prometer nuevas formas de sintaxis en acciones sin una
  tarea y pruebas específicas.
- Espree y Escodegen procesan correctamente el AST real del parser interno;
  no se debe confiar solo en que la salida sea sintácticamente válida.
- Jison deja de declarar y utilizar `esprima` como dependencia directa y el
  lockfile queda sincronizado.

## Fuera de alcance

Actualizar JSON5 o JSONSelect sin necesidad demostrada, modificar
`jison-lex`, modernizar todas las acciones semánticas o cambiar el formato
de los módulos generados. La migración del ejecutor de pruebas a `node:test`
es una tarea independiente.

