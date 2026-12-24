# PAGES — DevMap Ecuador

Cada página describe su objetivo, datos que necesita, componentes principales y comportamiento esperado.

---

## `/` — Landing Page

**Objetivo:** Primera impresión. Explicar qué es DevMap Ecuador, mostrar que hay actividad real y llevar al usuario a registrarse o explorar el directorio.

**Tipo de render:** Server Component con ISR (`revalidate = 3600`), revalidado además al guardar un perfil

**Secciones:**

1. **Hero**
   - Título: "El directorio del talento tech ecuatoriano"
   - Subtítulo breve explicando qué es
   - Dos CTAs: "Crear mi perfil" → `/register` y "Explorar devs" → `/devs`

2. **Ecosystem Stats** (datos reales de Supabase)
   - Total de devs registrados
   - Total de ciudades representadas
   - Top 3 tecnologías más usadas
   - % de devs disponibles (buscando empleo + abiertos a oportunidades)

3. **Últimos perfiles** (grid de 6 dev cards recientes)

4. **Ask AI preview** (solo con el chat activo; apagado, tampoco se muestra "Potenciado con inteligencia artificial." en el hero)
   - Sección que muestra el `/ask` como feature destacado
   - Ejemplos de preguntas: "¿Cuántos devs React hay en Quito?" / "¿Qué stack dominan los devs de Guayaquil?"
   - CTA: "Pregúntale a la IA" → `/ask`

5. **CTA final**
   - "¿Eres dev ecuatoriano? Súmate al mapa"
   - Botón → `/register`
   - Se resuelve en el cliente: con sesión muestra "Ver mi perfil" y compartir, o "Completar mi perfil" si aún no tiene perfil

---

## `/devs` — Directorio

**Objetivo:** Explorar todos los perfiles públicos con filtros.

**Tipo de render:** Client Component con datos iniciales desde servidor (ISR con `revalidate = 3600` + filtrado en cliente)

**Filtros disponibles:**
- Ciudad (select con ciudades de Ecuador)
- Tecnología (multi-select del catálogo)
- Disponibilidad (checkbox: Buscando empleo, Abierto a oportunidades, Freelance)

**Comportamiento:**
- Carga inicial muestra todos los perfiles públicos ordenados por fecha de creación (más recientes primero)
- Los filtros actualizan la lista en el cliente sin recargar página
- Si no hay resultados con los filtros aplicados: mensaje "No encontramos devs con esos criterios. ¡Sé el primero en registrarte con este stack!"
- Cada resultado es un `DevCard` clickeable que lleva a `/devs/[username]`

**DevCard muestra:**
- Avatar (o iniciales si no tiene foto)
- Nombre completo y username
- Ciudad y años de experiencia
- Disponibilidad (badge con color: verde = buscando, gris = empleado, azul = freelance)
- Primeras 4-5 tecnologías del stack (badges)

---

## `/devs/[username]` — Perfil Público

**Objetivo:** Página pública del dev. URL compartible.

**Tipo de render:** SSR con `generateMetadata` para SEO y Open Graph. Los perfiles ocultos usan metadatos genéricos sin datos del perfil y `noindex`

**Comportamiento:**
- Si el username no existe: 404
- Si `is_public = false`: mensaje "Perfil no disponible"

**Secciones:**

1. **Header del perfil**
   - Avatar grande, nombre, username, ciudad
   - Badge de disponibilidad
   - Links: GitHub, LinkedIn, Portfolio (solo los que tenga)
   - Años de experiencia

2. **Bio**
   - Texto libre del dev

3. **Stack tecnológico**
   - Badges agrupados por categoría (Frontend, Backend, Mobile, etc.)

4. **Experiencia laboral**
   - Entradas ordenadas por fecha de inicio DESC
   - Cada entrada: rol, empresa, rango de fechas (`formatDateRange`), badge "Actual" si is_current, descripción opcional
   - Solo se renderiza si hay al menos una entrada

5. **Proyectos destacados**
   - Cards con nombre, descripción y link (máx 3)

6. **Acción (solo visible para el dueño del perfil)**
   - Botón "Editar perfil" visible solo si el usuario autenticado es el dueño

---

## `/register` — Formulario de Perfil

**Objetivo:** Crear o editar el perfil del dev autenticado.

**Tipo de render:** Server Component (comprueba la sesión con `auth()`) con el formulario como Client Component

**Acceso:** Solo usuarios autenticados. Si no está logueado, redirige a `/sign-in`

**Comportamiento:**
- Si el usuario ya tiene perfil: carga los datos existentes para edición
- Si es primera vez: formulario vacío con username sugerido del email

**Campos del formulario:**

| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| Username | Text | Sí | Validar único, solo letras/números/guiones, min 3 chars |
| Nombre completo | Text | Sí | |
| Ciudad | Select | Sí | Lista de ciudades ecuatorianas principales |
| Bio | Textarea | No | Max 500 caracteres con contador |
| Años de experiencia | Number | No | Min 0, max 40 |
| Disponibilidad | Select | Sí | Las 4 opciones definidas en el modelo |
| Stack tecnológico | Multi-select | Sí | Del catálogo de `technologies`, mín 1 |
| GitHub URL | Text | No | Validar formato URL |
| LinkedIn URL | Text | No | Validar formato URL |
| Portfolio URL | Text | No | Validar formato URL |
| Avatar | URL de imagen | No | En MVP: URL externa. Nice to have: upload |

**Proyectos (sección separada dentro del mismo formulario):**
- Hasta 3 proyectos
- Cada uno: nombre, descripción (max 300 chars), URL
- Botón para agregar/eliminar proyectos dinámicamente

**Experiencia laboral (sección separada dentro del mismo formulario):**
- Hasta 5 entradas
- Cada una: empresa (requerido), rol (requerido), checkbox "trabajo actual", fecha inicio (month input, requerido), fecha fin (month input, deshabilitado si is_current), descripción (max 300 chars con contador)
- Validación: fecha fin > fecha inicio cuando no es trabajo actual
- Botón para agregar/eliminar entradas dinámicamente

**Validación:**
- Formulario con react-hook-form + zod para validación del lado cliente
- Username único verificado contra Supabase antes de guardar

**Al guardar:**
- Upsert en tabla `profiles`
- Eliminar y reinsertar en `profile_technologies`
- Eliminar y reinsertar en `projects`
- Eliminar y reinsertar en `work_experience`
- Redirigir a `/devs/[username]` con toast de éxito

---

## `/ask` — Chat con IA ⭐

**Objetivo:** El wow factor. Un chat donde la IA responde preguntas sobre el ecosistema tech ecuatoriano usando los perfiles reales registrados.

**Tipo de render:** Client Component con llamada al API Route `/api/ask`

**Chat apagado** (`NEXT_PUBLIC_ASK_ENABLED` distinto de `true`, por defecto): la página muestra un aviso estático "El chat no está disponible por ahora" con enlace a `/devs` y lleva `noindex`; `/api/ask` responde 503 y la navegación no enlaza a `/ask`. Lo que sigue describe el chat activo.

**UI:**
- Interfaz de chat simple: historial de mensajes arriba, input abajo
- Mensajes del usuario a la derecha (bubble azul), respuestas de la IA a la izquierda (bubble gris)
- Indicador de "escribiendo..." mientras espera respuesta
- Preguntas sugeridas al iniciar (chips clickeables):
  - "¿Cuántos devs hay registrados?"
  - "¿Cuáles son las tecnologías más usadas?"
  - "¿Cuántos devs están buscando empleo en Quito?"
  - "¿Qué devs tienen experiencia en React Native?"

**Flujo del API Route `/api/ask`:**

```
1. Recibe la pregunta del usuario
2. Consulta Supabase para obtener contexto:
   - Total de perfiles
   - Lista de devs con nombre, ciudad, stack, disponibilidad
   - Stats del ecosistema (top tecnologías, ciudades, disponibilidad)
3. Construye system prompt con ese contexto
4. Llama a Claude API con la pregunta + contexto
5. Retorna la respuesta en streaming
```

Requiere sesión (401 sin ella). La pregunta admite máximo 500 caracteres y cada usuario tiene un límite de 5 preguntas por minuto y 30 por día (429 con `Retry-After`).

**System prompt base para Claude:**
```
Eres el asistente de DevMap Ecuador, un directorio del talento tech ecuatoriano.
Tienes acceso a los datos reales de los desarrolladores registrados en la plataforma.
Responde preguntas sobre el ecosistema tech de Ecuador de forma clara, amigable y en español.
Si te preguntan algo que no está en los datos, dilo honestamente.
No inventes información.

DATOS ACTUALES DEL ECOSISTEMA:
[contexto dinámico de Supabase aquí]
```

---

## `/feedback` — Formulario de feedback

**Objetivo:** Canal directo para reportar bugs, sugerir mejoras o proponer features. No requiere autenticación.

**Tipo de render:** Server Component con Client Component interno (`FeedbackForm`)

**Acceso:** Público, sin autenticación requerida

**Secciones:**

1. **GitHub** (tono técnico)
   - Descripción del proyecto open source
   - Botón "Reportar issue" → `https://github.com/christhoph/dev-map-ecuador/issues/new`
   - Botón "Ver repositorio" → `https://github.com/christhoph/dev-map-ecuador`
   - Separador visual "o si prefieres" hacia el formulario

2. **Formulario** (`FeedbackForm`)
   - Tipo: bug / mejora / feature (requerido)
   - Título: texto corto (requerido, min 3 / max 100 chars)
   - Descripción: textarea con contador de caracteres (requerido, min 10 / max 500)
   - Página donde ocurrió: opcional (landing, directorio, perfil, ask, registro, otra)
   - Nombre: opcional (max 80 chars)
   - Email de contacto: opcional (validado como email válido)
   - Estado de éxito inline: reemplaza el formulario, no usa toast

**API:** `POST /api/feedback` — valida con zod, limita a 5 envíos por hora por IP (429 con `Retry-After`) e inserta en tabla `feedback` de Supabase con service role key

---

## `/sign-in` y `/sign-up` — Autenticación

Manejadas completamente por Clerk. Páginas mínimas que renderizan los componentes de Clerk (`<SignIn />` y `<SignUp />`).

Después del login exitoso → redirige a `/register` para completar perfil.

---

## Rutas protegidas

`proxy.ts` ejecuta `clerkMiddleware()` sin proteger rutas. Cada recurso comprueba la sesión con `auth()`:

| Recurso | Sin sesión |
|---|---|
| `/register` | Redirige a `/sign-in` |
| `/api/ask` | Responde 401 |
| `saveProfile` (server action) | Devuelve error "No autenticado" |

Todo lo demás es público.
