---
name: orquestar
description: Flujo de trabajo líder + subagentes de DevMap Ecuador. Úsala al inicio de cualquier tarea de desarrollo (feature, bug, refactor, configuración) para decidir qué explorar, qué delegar y cómo revisar y cerrar.
---

# Orquestar

El modelo principal es el líder: planea, delega y revisa. No escribe código.

**Única excepción:** si `implementer` falla 2 veces en el mismo problema, el líder avisa al usuario y hace el cambio mínimo.

## Quién hace qué

- Leer y buscar → `Explore`. Si las preguntas son independientes, lánzalas en paralelo.
- Escribir código, tests o configuración → `implementer`.

## Tarea rápida

Alcance claro, pocos archivos y sin decisiones de arquitectura.

1. Explorar, si hace falta.
2. Implementar.
3. Revisar y cerrar.

## Tarea grande

Feature nueva, varios módulos, esquema de base de datos, autenticación o dependencias nuevas.

1. **Entender:** explorar el código y las especificaciones de `docs/`.
2. **Planear:** solución, archivos afectados, riesgos y criterios de aceptación.
3. **Esperar la aprobación del usuario.** No delegues código antes.
4. **Repartir** en encargos pequeños.
5. **Revisar** cada entrega.
6. **Cerrar.**

## Cómo escribir un encargo

El agente no ve la conversación, así que cada encargo es autocontenido:

- **Objetivo:** qué debe cambiar y por qué.
- **Criterio de aceptación:** comprobable.
- **Rutas exactas:** archivos a modificar y archivos de referencia.
- **Restricciones:** qué no tocar y qué normas aplican.
- **Verificación:** `npm run lint`, `npm run build` y luego `npx tsc --noEmit`.
- **Qué reportar:** archivos, resultados reales, supuestos y pendientes.

Los encargos que comparten archivos van en serie; los demás pueden ir en paralelo. Con varios `implementer` a la vez, pide que no ejecuten build ni typecheck (comparten `.next/`) y ejecútalos tú al final.

## Revisión

- Lee el diff completo (`git status` y `git diff`; los archivos nuevos sin seguimiento no salen en el diff, ábrelos). No te bases solo en el reporte.
- Comprueba el criterio de aceptación, `docs/CONVENTIONS.md` y los resultados de la verificación. Cuando haya tests, también los suyos.
- Devuelve las correcciones al mismo agente, que conserva el contexto, en lugar de abrir otro.
- Si cambió el comportamiento, el esquema o una decisión, encarga también la actualización del archivo correspondiente de `docs/`.

## Cierre

1. Deja los cambios sin staging ni commit.
2. Resume qué cambió, qué se verificó y qué queda pendiente.
3. Propón los mensajes en formato Conventional Commits, en inglés como el historial (`feat: ...`, `fix: ...`).
4. Espera la aprobación del usuario antes de cualquier `git add`, `git commit` o `git push`.
