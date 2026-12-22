# Plan para documentación JSDoc y GitHub Pages

## Evaluación

La idea es correcta y complementaria a la documentación Markdown existente:

- Markdown explica conceptos, instalación y trabajo con gramáticas.
- JSDoc describe clases, funciones, opciones y tipos de la API JavaScript.
- GitHub Pages permite publicar una referencia estable y navegable.

Conviene separar la referencia pública de la implementación. No se debe publicar
como API estable cada detalle privado del generador LR o de las funciones
internas de transformación.

## Alcance inicial

1. Documentar la API exportada por `lib/jison.js`:
   - `Jison.version`.
   - `Jison.Parser`.
   - `Jison.Generator`.
   - `LR0Generator`, `SLRGenerator`, `LALRGenerator`, `LR1Generator`.
   - `LLGenerator`.
   - Métodos públicos de generación: `generate`, `generateCommonJSModule`,
     `generateESModule`, `generateAMDModule`, `generateModule`,
     `generateTypes`, `createParser`, `parseTable`, `nullable` y tablas.
2. Documentar la CLI en `lib/cli.js`:
   - argumentos de gramática y lexer;
   - entrada desde archivo o stdin;
   - formatos CommonJS, AMD, JS y ESM;
   - `--types` y sus restricciones;
   - resultados y errores de escritura.
3. Documentar el parser generado:
   - exportaciones CommonJS: `parser`, `Parser`, `parse`, `main`;
   - exportación ESM: `parser`;
   - métodos y propiedades principales: `parse`, `yy`, `lexer`, `Parser`,
     `parseError` y parámetros adicionales;
   - diferencias entre entrada interactiva, archivo y stdin;
   - uso del ejemplo `examples/calculator.cjs` o `calculator.mjs`.

Los métodos internos usados para construir tablas, transformar AST o insertar
código generado deben marcarse `@internal` o no incluirse en la entrada JSDoc
pública.

## Preparación del código

### Fase 1. Configuración

#### Estado

- Añadida la dependencia de desarrollo `jsdoc`.
- Añadido `jsdoc.json`, siguiendo el patrón de `jison-lex`.
- Añadidos los scripts `docs` y `docs:serve`.
- `lib/jison.js` y `lib/cli.js` quedan incluidos como fuentes iniciales.
- `docs/` usa `docs/home.md` como portada y excluye `node_modules` y pruebas.
- Validado localmente: `npm run docs` genera `docs/index.html` sin errores.

La referencia aún no contiene páginas de API detalladas hasta completar la fase
de comentarios JSDoc. En esta fase se ha establecido únicamente la
infraestructura reproducible de generación y la salida local.

#### Goals of this phase
- Añadir `jsdoc` como dependencia de desarrollo.
- Crear `jsdoc.json` con:
  - `lib/jison.js`;
  - `lib/cli.js`;
  - un ejemplo público seleccionado;
  - exclusión de `node_modules`, pruebas y archivos privados;
  - destino `./docs`;
  - `README.md` como portada;
  - plugin Markdown;
  - archivos fuente opcionales solo para la API pública.
- Añadir scripts al `package.json`:
  - `docs`: generar JSDoc;
  - `docs:serve`: servir `./docs` localmente;
  - opcionalmente `docs:check`: generar documentación en modo CI.

### Fase 2. Comentarios JSDoc

#### Estado

- Añadidos comentarios JSDoc a `Jison.Generator`, `Jison.Parser` y los métodos
  públicos de generación del módulo LR.
- Añadidos comentarios JSDoc a `cli.main` y a la lectura de opciones.
- Añadidos tipos documentales iniciales para gramáticas, opciones, errores y
  argumentos de parse.
- Queda pendiente documentar tablas concretas, métodos de los generadores
  especializados y la forma exacta de los valores devueltos por los parsers.

#### Goals of this phase

- Añadir bloques JSDoc a las funciones constructoras y métodos públicos.
- Tipar parámetros, retornos, opciones y errores con `@param`, `@returns`,
  `@throws`, `@example`, `@typedef` y `@property`.
- Definir tipos documentales para:
  - `Grammar`;
  - `GeneratorOptions`;
  - `ParseErrorHash`;
  - `LexerInterface`;
  - `Parser`;
  - módulos generados CommonJS y ESM.
- Mantener la documentación sincronizada con `lib/jison.d.ts`.
- Aclarar los límites de inferencia: Jison no deduce automáticamente tipos de
  acciones semánticas, `moduleInclude`, `moduleMain` ni `parseParams`.
- Marcar explícitamente como conservadores los tipos por defecto.

### Fase 3. Ejemplos

#### Estado inicial

- Añadido `examples/calculator-example.js` como módulo JSDoc documentado.
- La portada JSDoc usa `docs/home.md`, que resume el proyecto y enlaza README,
  API y ejemplos ejecutables.
- La calculadora se usa como ejemplo principal para CommonJS, ESM, archivo y
  stdin.
- JSDoc genera una página `module-CalculatorExample.html`.
- Los comandos CommonJS y ESM se han generado y ejecutado, ambos con resultado
  `14`.
- Añadido `examples/generate-calculator.cjs` para demostrar:
  - creación directa con `Jison.Parser`;
  - generación CommonJS con `generateCommonJSModule`;
  - generación ESM con `generateESModule`.
- Documentados en la página de la calculadora los consumidores
  `use-calculator.cts` y `use-calculator.mts`, junto con la generación de
  `calculator.d.cts` y `calculator.d.mts`.
- Los consumidores TypeScript CommonJS y ESM compilan con TypeScript mínimo y
  actual y se ejecutan como ejemplos.
- Añadido `npm run test:consumer` para verificar el consumo desde un proyecto
  temporal instalado desde tarballs, incluyendo parsers autónomos sin Jison.
  Validado: el proyecto temporal instala Jison y `jison-lex`, genera
  parsers CommonJS/ESM y los consume sin consultar el registro privado.
- Integrado `npm run test:consumer` en la matriz de CI después de instalar las
  dependencias y ejecutar las pruebas de tipos.

La documentación usa los archivos generados solo como resultados de ejecución,
no como fuentes JSDoc.

También quedan cubiertos los consumidores TypeScript existentes y los ejemplos
CommonJS/ESM de la calculadora. Por ello la fase 3 puede considerarse
completa.

#### Goals of this phase

- Mantener como ejemplo principal la calculadora:
  - código `.jison`;
  - generación CommonJS;
  - generación ESM;
  - ejecución por archivo y por stdin;
  - declaraciones TypeScript opcionales.
- No publicar archivos generados grandes como documentación fuente salvo que
  sean necesarios para demostrar el parser generado.
- Usar una página o sección que muestre:
  - creación programática;
  - generación de código;
  - ejecución de un parser generado;
  - consumo CommonJS y ESM;
  - uso de una CLI y del argumento `-`.

### Fase 4. Integración de CI

#### Estado

- El workflow ejecuta `npm run docs:check` en un job independiente de Node 24.
- El job utiliza `npm ci` y la autenticación de GitHub Packages.
- Se sube `docs/` mediante `actions/upload-pages-artifact`.
- La auditoría falla ante enlaces relativos rotos en el HTML generado.
- Los enlaces a archivos de `examples/` se han convertido en enlaces absolutos
  al repositorio para que funcionen también fuera del árbol local.
- Activado `deploy-pages` automático desde los pushes a `master`, después de
  que pasen tests y `docs:check`.

#### Goals of this phase

- Añadir una ejecución `npm run docs` a la matriz o a un job independiente.
- Publicar el directorio `docs` como artefacto y comprobar que contiene:
  - `index.html`;
  - páginas de módulos y clases públicas;
  - enlaces internos válidos.
- Añadir el flujo de GitHub Pages:
  - permisos `pages: write` y `id-token: write`;
  - `actions/configure-pages`;
  - `actions/upload-pages-artifact`;
  - `actions/deploy-pages`;
  - ejecución únicamente en `push` a la rama principal y con tests verdes.
- Mantener un entorno de Pages separado de los jobs de publicación del paquete.
- Mantener GitHub Packages como autenticación independiente de Pages.

### Fase 5. Entrega

#### Estado

- `package.json` registra la URL pública de GitHub Pages como `homepage`.
- El README principal y el README de ejemplos enlazan la documentación.
- La portada JSDoc toma automáticamente la versión de `package.json`: `npm run docs`
  sustituye `{{VERSION}}` en una copia temporal de `docs/home.md`. `docs:check`
  verifica la versión en el HTML generado.
- `docs:check` audita enlaces relativos, rutas locales/privadas y la sintaxis
  de enlaces externos.
- El despliegue automático está limitado a pushes a `master`.
- No se mantienen versiones históricas de documentación en esta etapa.

- Publicar la documentación en una URL explícita y registrarla en:
  - `package.json` mediante `homepage`;
  - README principal;
  - README de ejemplos;
  - workflow o documentación de contribución.
- Revisar que no aparezcan secretos, rutas locales ni nombres temporales.
- Añadir una sección de versión o fecha de generación para distinguir la
  documentación del código publicado.
- Comprobar enlaces externos e internos con una auditoría simple.
- Considerar versiones históricas de documentación solo después de publicar
  la versión actual; no mezclar ambas hasta tener automatización por etiquetas.

## Criterios de aceptación

- `npm run docs` genera una documentación reproducible sin errores ni warnings
  inesperados.
- La CLI, `Parser`, `Generator` y los generadores concretos aparecen como API
  pública.
- La documentación explica parsers CommonJS y ESM sin afirmar que exportan
  conjuntos idénticos.
- Los ejemplos funcionan localmente y en la CI.
- GitHub Pages publica solo desde la rama principal y después de tests y
  generación exitosos.
- La documentación no revela métodos privados ni credenciales.
- Los resultados de JSDoc y los tipos TypeScript describen el mismo contrato
  público.