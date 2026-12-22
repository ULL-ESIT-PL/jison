# From test to node:test

Merece la pena migrar, pero le daría una prioridad media: moderniza la infraestructura y elimina una dependencia antigua, aunque no mejora directamente la funcionalidad de Jison.

Lo haría antes de cambios grandes en el generador, para tener una base de pruebas más fácil de mantener. La migración debería conservar los casos actuales y corregir el test de precedencia sobrescrito que documentamos en [tests/README.md](/tests/README.md).