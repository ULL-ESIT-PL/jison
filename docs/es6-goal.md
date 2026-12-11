# Generación de módulos ES6 en Jison: estudio del objetivo

## Objetivo

Actualizar `@ull-esit-pl/jison` para que genere parsers como módulos ES6/ESM, de forma análoga a la generación que ya ofrece `@ull-esit-pl/jison-lex`.

El objetivo se refiere a los **parsers generados**, no a convertir el paquete generador `jison` a ESM. El paquete puede seguir publicándose y cargándose como CommonJS.

## Estado actual

- En [`lib/jison.js`](../lib/jison.js), `generate()` selecciona entre los formatos `js` (IIFE), `amd` y, por defecto, CommonJS. No hay un generador ESM de parser.
- El código central de generación ya produce el objeto parser y, si la gramática incluye un lexer, lo incorpora al parser como código generado. Esto permite añadir un envoltorio ESM sin depender necesariamente de un archivo de lexer generado por separado.
- `createParser()` enlaza los métodos de generación existentes a la instancia del parser. Un método ESM nuevo deberá exponerse también allí para que la API programática sea coherente.
- [`lib/cli.js`](../lib/cli.js) ofrece `commonjs` como formato predeterminado y no anuncia `es6`/`esm`.
- `jison-lex` ya admite `es6` y `esm`, y exporta el lexer y una función `lex`; sus generadores en `../jison-lex/index.js` son una referencia útil para la CLI y el formato de salida.
- Las pruebas de generación de parsers están en [`tests/parser/generator.js`](../tests/parser/generator.js). Muchas ejecutan la salida con `eval()`, lo que no permite probar archivos que contienen `export` o `import`.

## Propuesta de diseño

### 1. Definir la API ESM generada

Como mínimo, conviene ofrecer exportaciones con nombre equivalentes a la API CommonJS actual:

- `parser`: instancia del parser generado.
- `Parser`: constructor de instancias independientes.
- `parse`: función de conveniencia que delega en `parser.parse()`.

Se puede añadir `default` apuntando a `parser` para permitir `import parser from ...`, pero es una decisión de API que debe documentarse y probarse. Hemos  decidido que el parser ESM generado NO debe conservar la capacidad de ejecutarse directamente desde Node que ofrece la salida CommonJS mediante `main`. 

#### **Sobre la API del generador:**

- `generateESM()`: función que genera un parser en formato ESM.
- Permitir `generate({ moduleType: 'es6' })` o `generate({ moduleType: 'esm' })`
- Aceptar esos formatos en la CLI. 
- El formato predeterminado seguiría siendo CommonJS.

#### **Sobre la API del archivo generado:** 

Exportar solo `parser`. Ese objeto ya ofrece `.parse()`, `.Parser` y, si existe, `.lexer`; no hace falta duplicar esas propiedades como exportaciones separadas ni añadir `default` o `main`.

Uso: 

```js
import { parser } from './myparser.mjs';
const result = parser.parse(input);
```

### 2. Reutilizar la generación existente

Añadir un generador ESM en `lib/jison.js` que reutilice el objeto parser, la tabla, el código común y el lexer generados actualmente. Evitar duplicar la lógica de generación del parser.

Conectar el nuevo generador en:

1. `generate()`, para seleccionar ESM cuando `moduleType` sea `es6` o `esm`.
2. `createParser()`, para que la instancia creada ofrezca el método ESM junto con los demás métodos de generación.
3. Las opciones de gramática y las opciones de la CLI, manteniendo CommonJS como valor predeterminado para no cambiar el comportamiento existente.

El lexer incluido en el parser puede seguir generándose mediante su forma autónoma/IIFE y quedar adjunto al objeto parser; el archivo resultante será un módulo ESM por sus exportaciones. No parece necesario convertirlo en una importación separada en esta primera implementación.

### 3. Actualizar CLI y documentación

Actualizar la ayuda de `-m/--module-type` para listar `es6` y `esm`, siguiendo la convención de `jison-lex`. Documentar tanto la CLI como la API programática y añadir un ejemplo que genere un archivo `.mjs` y lo importe desde otro módulo.

Se recomienda no cambiar la extensión automática actual de salida (`.js`). Para generar un archivo `.mjs`, el usuario puede indicarlo con `-o`. Así se mantiene el comportamiento histórico y se deja explícita la extensión deseada.

### 4. Tratar `moduleInclude` con cuidado

`moduleInclude` se inserta en el ámbito generado del parser. Los usos actuales deben continuar funcionando, pero las sentencias ESM `import` solo son válidas en el nivel superior del módulo y no necesariamente dentro del ámbito generado. No prometer que `moduleInclude` admite imports ESM sin diseñar una ubicación de nivel superior, documentarla y cubrirla con pruebas. Para la primera versión, lo más acotado es preservar el comportamiento actual.

## Plan de implementación

1. Acordar la forma de las exportaciones ESM, incluida la decisión sobre `default` y ejecución directa con Node.
2. Implementar `generateESModule()` y conectarlo a `generate()` y `createParser()`.
3. Añadir `es6`/`esm` a la CLI, manteniendo `commonjs` como predeterminado.
4. Documentar la generación e importación de un parser ESM.
5. Añadir pruebas que carguen la salida como ESM real, además de conservar las pruebas existentes de CommonJS, AMD e IIFE.

## Pruebas y criterios de aceptación

Probar la salida ESM escribiéndola en un archivo `.mjs` temporal e importándola con Node; no usar `eval()` como sustituto de la carga ESM. Cubrir:

- generación e importación del parser y las exportaciones acordadas;
- parseo válido, tanto con lexer integrado en la gramática como sin él;
- acciones semánticas y `moduleInclude` compatible con el ámbito existente;
- selección de formato mediante API y CLI, incluidos los alias `es6` y `esm`;
- el formato predeterminado CommonJS y las pruebas actuales de CommonJS, AMD e IIFE, para detectar regresiones.

El objetivo se considera cumplido cuando el parser ESM generado se puede importar y usar en Node, la CLI puede seleccionarlo, la API documentada está disponible y los formatos previos mantienen su comportamiento.

## Decisión de alcance

No añadir `"type": "module"` a `jison/package.json`: eso cambiaría cómo Node interpreta los archivos del propio generador y es independiente de generar parsers ESM. Tampoco cambiar por defecto la extensión de salida ni rediseñar `moduleInclude` en este trabajo.