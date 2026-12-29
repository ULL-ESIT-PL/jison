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
- **`onDemandLookahead`**: en LALR calcula anticipaciones solo donde hacen falta. Según el código, puede acelerar la generación a cambio de tablas mayores.
- **`token-stack`**: permite que el lexer devuelva varios tokens como un array; se consumen en orden inverso. Es útil, por ejemplo, para `INDENT` y `DEDENT`.

Algunas ya pueden indicarse dentro de la gramática, como `%options token-stack` en `semwhitespace.jison` 

**Nota de Casiano**: Véase [/examples/semwhitespace/README.md#semantic-whitespace-example](/examples/semwhitespace/README.md#semantic-whitespace-example) y [/examples/semwhitespace/semwhitespace_lex.jison#L21-L49](/examples/semwhitespace/semwhitespace_lex.jison#L21-L49)). 


La CLI aportaría una alternativa sin editarla.

Propondría `--module-name`, `--no-default-resolve`, `--on-demand-lookahead` y `--token-stack`. 

Para `moduleMain`, preferiría estudiar una opción que lea código de un archivo, en vez de escribir JavaScript en la línea de comandos. 

También habría que definir cómo prevalecen las opciones de la CLI frente a las de la gramática y preservar los valores actuales cuando no se indiquen.