@AGENTS.md

## Flujo de trabajo

En la sesión principal, usa la habilidad `orquestar` al inicio de toda tarea de desarrollo. El modelo principal planea, delega y revisa; los subagentes ejecutan su encargo directamente.

- `Explore` (`.claude/agents/explore.md`): solo lectura. Localiza archivos, resume especificaciones y verifica el estado del código.
- `implementer` (`.claude/agents/implementer.md`): escribe código, tests y configuración a partir de un encargo ya planeado.

Ningún agente hace staging ni commits sin aprobación del usuario.
