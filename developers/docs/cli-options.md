# Considering Adding Jison opptions to the Jison CLI

## El Problema

Me parece que en la CLI de Jison no tenemos forma de manipular algunas de las `Options` para la generación. 
La interface `Options` es:

```ts
interface Options {
        type?: ParserType;  // si existe
        moduleType?: ModuleType; // si existe
        moduleName?: string; // No lo veo
        moduleMain?: string | ((args: string[]) => unknown); // creo que no
        debug?: boolean; // si existe
        noDefaultResolve?: boolean; // ¿Que hace esta opción?
        onDemandLookahead?: boolean; // Que hace esta opción?
        "token-stack"?: boolean;  // Que hace esta opción?
    }
```

Creo que sería bueno tener form de manipular estas opciones desde la CLI. ¿Cómo lo ves?

## Consideraciones de Copilot 

Sí, lo veo útil, especialmente para experimentar sin modificar la gramática. 

Las opciones que preguntas hacen lo siguiente:

- **`noDefaultResolve`**: conserva los conflictos que se resolverían por defecto; un parser que encuentre una acción ambigua puede fallar. Es principalmente útil para diagnóstico.

  **Nota de Casiano**: Hace mucho tiempo escribí un artículo 
  "Solving difficult LR parsing conflicts by postponing them."
  donde se describe una estrategia para resolver conflictos LR difíciles. La idea es que, en algunos casos, la resolución de conflictos puede ser pospuesta hasta el tiempo de parseo, lo que permite manejar situaciones complejas que no pueden resolverse estáticamente. Esta estrategia se conoce como Postponed Conflict Resolution (PPCR). Esta opción podría servirme para experimentar con esa estrategia en Jison.

  Está disponible en: https://www.researchgate.net/publication/220117739_Solving_difficult_LR_parsing_conflicts_by_postponing_them
- **`onDemandLookahead`**: pretende que LALR calcule anticipaciones solo donde hacen falta. Según el código, podría acelerar la generación a cambio de tablas mayores, pero actualmente la opción no se aplica como se espera; véase la explicación de abajo.

  **Nota de Casiano**: Esta opción cuando se usa desde la gramática no se activa como debería.

- **`token-stack`**: permite que el lexer devuelva varios tokens como un array; se consumen en orden inverso. Es útil, por ejemplo, para `INDENT` y `DEDENT`.

- Algunas ya pueden indicarse dentro de la gramática, como `%options token-stack` en `semwhitespace.jison` 

  **Nota de Casiano**: Véase 
  - [/examples/semwhitespace/README.md#semantic-whitespace-example](/examples/semwhitespace/README.md#semantic-whitespace-example) y 
  - [/examples/semwhitespace/semwhitespace_lex.jison#L21-L49](/examples/semwhitespace/semwhitespace_lex.jison#L21-L49)). 

  La CLI aportaría una alternativa sin editarla.

  **Nota de Casiano**: Algunas opciones como `%token-stack` no deberían estar en la CLI y quizá también al revés.

Propondría 
- `--module-name`,  **Nota de Casiano**: Esta opción si la propondría añadir a la CLI
- `--no-default-resolve`, **Nota de Casiano**: No por ahora
- `--on-demand-lookahead` y **Nota de Casiano**: No por ahora
- `--token-stack`. **Nota de Casiano**:  No.
- Para `moduleMain`, preferiría estudiar una opción que lea código de un archivo, en vez de escribir JavaScript en la línea de comandos. 

  **Nota de Casiano**: Me parece bien y es de las que añadiría a la CLI.

También habría que definir cómo prevalecen las opciones de la CLI frente a las de la gramática y preservar los valores actuales cuando no se indiquen.
que 

## Duda: ¿Que options están soportadas cuando la entrada es la gramática en formato String via `%options`?

La directiva se escribe **`%options`**, en plural. En una gramática textual, cada nombre indicado se almacena con valor `true` en `grammar.options`. Por ejemplo:

```jison
%options token-stack noDefaultResolve
%%
S : x ;
```

Al procesar esta gramática, `ebnf-parser` produce `options: { "token-stack": true, noDefaultResolve: true }`. La directiva admite varios nombres, pero no valida que sean opciones conocidas: un nombre desconocido también se guarda y, si ningún componente lo utiliza, no tiene efecto. En la versión actual, `%option` en singular se ignora, sin advertencia.

De los campos de `Options`, las opciones booleanas relevantes son:

| Directiva | Comportamiento actual |
| --- | --- |
| `%options token-stack` | Activa el soporte para que el lexer devuelva un array de tokens, que el parser consume mediante `pop()`. |
| `%options noDefaultResolve` | Conserva las acciones en los conflictos que se resolverían por defecto, para poder examinarlos o experimentar con ellos. El parser puede fallar si llega a una celda con varias acciones. |
| `%options debug` | Activa las trazas del generador al usar la API. **Con la CLI no se conserva**: esta sobrescribe el valor con el de `-t`/`--debug`, incluso cuando no se ha indicado ese argumento. |
| `%options onDemandLookahead` | Se guarda, pero **actualmente no activa** el comportamiento previsto en LALR, ni mediante la API ni mediante la CLI. El constructor LALR lee la opción del objeto de gramática recibido, en lugar de las opciones combinadas. También se ha comprobado que pasarla en el argumento `options` de la API no la activa. |

Esta última limitación es un defecto de la implementación actual, no una restricción de la sintaxis. Los detalles están en [`lib/jison.js`](../../lib/jison.js); la sobrescritura de `debug` está en [`lib/cli.js`](../../lib/cli.js).

La directiva **no permite asignar valores**: por ejemplo, `%options type=lr0` no establece `type` a `"lr0"`, sino que produce `type: true` y `lr0: true`. Por tanto, no sirve para configurar correctamente `type`, `moduleType`, `moduleName` ni `moduleMain`, que requieren otros valores. Estos pueden indicarse en las opciones de una gramática JSON o mediante la API; la CLI ofrece `-p` para el tipo de parser y `-m` para el formato del módulo.

La precedencia de la CLI depende de la opción: `-p` explícito sobrescribe `options.type` de la gramática; si no se indica, se usa el valor de la gramática o LALR por defecto. En cambio, la CLI solo establece `moduleType` si no existe ya en las opciones de la gramática. Como se ha visto, `debug` se trata de otra manera.

### Opciones del lexer

Una directiva `%options` **dentro de `%lex ... /lex`** configura el lexer y se almacena en `grammar.lex.options`, no en `grammar.options`. Por ejemplo:

```jison
%lex
%options flex ranges
%%
[x] return 'x';
/lex

%options token-stack
%%
S : x ;
```

Aquí `flex` y `ranges` son opciones del lexer; `token-stack` es una opción del parser. El lexer también reconoce, entre otras, `backtrack_lexer` y `case-insensitive`.

## Implementing `--module-name` in the CLI

Se ha añadido `--module-name <NAME>` para elegir explícitamente el identificador del parser generado:

```sh
../lib/cli.js calculator.jison -m commonjs -o calculator.js --module-name calculatorParser
```

En este ejemplo el código declara `var calculatorParser = ...`. La opción también afecta al identificador interno de CommonJS, pero sus exportaciones siguen llamándose `parser`, `Parser`, `parse` y `main`. En AMD y ESM el generador utiliza el identificador fijo `parser`, por lo que la opción no cambia esos módulos ni sus exportaciones. Tampoco modifica el JSON producido con `--to-json`.

El nombre explícito prevalece sobre el derivado del archivo de salida o entrada y sobre `options.moduleName` de una gramática JSON. Sin la opción se conserva el comportamiento anterior: si hay un archivo de salida o entrada, se deriva el nombre de él; con entrada y salida estándar, se usa el nombre de la gramática si existe o `parser` por defecto.

El nombre debe ser un identificador JavaScript ASCII válido en ECMAScript 5 y no una palabra reservada; de lo contrario, la CLI informa del error antes de escribir archivos. Conviene evitar nombres que oculten variables del entorno, como `exports`, `require`, `Object` o nombres utilizados en las acciones de la gramática.

Con `--types` y salida CommonJS se mantiene `parser` como identificador interno por defecto, para que el nombre del archivo no oculte variables del entorno. Si se indica `--module-name`, se usa el nombre explícito también en este caso y corresponde al usuario evitar esas colisiones. Las declaraciones TypeScript conservan los mismos nombres exportados.

