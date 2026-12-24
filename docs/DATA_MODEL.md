# DATA_MODEL — DevMap Ecuador

## Base de datos: Supabase (PostgreSQL)

---

## Tablas

### `profiles`
Perfil público de cada desarrollador. Un usuario registrado tiene exactamente un perfil.

```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_user_id TEXT UNIQUE NOT NULL,       -- ID del usuario en Clerk
  username TEXT UNIQUE NOT NULL,            -- URL pública: /devs/username
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  avatar_url TEXT,
  city TEXT NOT NULL,                       -- Ciudad en Ecuador (ej: 'Quito', 'Guayaquil')
  bio TEXT,                                 -- Descripción corta, max 500 chars
  years_experience INT,                     -- Años de experiencia aproximados
  availability TEXT NOT NULL DEFAULT 'empleado',
    -- Valores: 'empleado' | 'freelance' | 'buscando_empleo' | 'abierto_oportunidades'
  github_url TEXT,
  linkedin_url TEXT,
  portfolio_url TEXT,
  is_public BOOLEAN DEFAULT true,           -- Si el perfil es visible en el directorio
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

---

### `technologies`
Catálogo de tecnologías disponibles. Precargado con las más comunes.

```sql
CREATE TABLE technologies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,    -- Ej: 'React', 'Python', 'PostgreSQL'
  category TEXT NOT NULL,       -- 'Frontend' | 'Backend' | 'Mobile' | 'Design' | 'Design System' | 'DevOps' | 'Data' | 'Gaming' | 'Testing' | 'Other'
  created_at TIMESTAMPTZ DEFAULT now()
);
```

**Datos iniciales a insertar:**
```sql
-- Frontend
INSERT INTO technologies (name, category) VALUES
('React', 'Frontend'), ('Next.js', 'Frontend'), ('Vue.js', 'Frontend'),
('Angular', 'Frontend'), ('TypeScript', 'Frontend'), ('JavaScript', 'Frontend'),
('Tailwind CSS', 'Frontend'), ('HTML/CSS', 'Frontend'), ('Svelte', 'Frontend');

-- Backend
INSERT INTO technologies (name, category) VALUES
('Node.js', 'Backend'), ('Python', 'Backend'), ('Django', 'Backend'),
('FastAPI', 'Backend'), ('NestJS', 'Backend'), ('Express', 'Backend'),
('PHP', 'Backend'), ('Laravel', 'Backend'), ('Java', 'Backend'),
('Spring Boot', 'Backend'), ('Go', 'Backend'), ('Ruby on Rails', 'Backend'),
('.NET', 'Backend'), ('C#', 'Backend');

-- Mobile
INSERT INTO technologies (name, category) VALUES
('React Native', 'Mobile'), ('Flutter', 'Mobile'),
('Swift', 'Mobile'), ('Kotlin', 'Mobile'), ('Expo', 'Mobile');

-- DevOps / Infra
INSERT INTO technologies (name, category) VALUES
('Docker', 'DevOps'), ('AWS', 'DevOps'), ('GCP', 'DevOps'),
('Azure', 'DevOps'), ('GitHub Actions', 'DevOps'), ('Linux', 'DevOps'),
('Kubernetes', 'DevOps'), ('Terraform', 'DevOps');

-- Bases de datos
INSERT INTO technologies (name, category) VALUES
('PostgreSQL', 'Data'), ('MongoDB', 'Data'), ('MySQL', 'Data'),
('Firebase', 'Data'), ('Redis', 'Data'), ('Supabase', 'Data');

-- Gaming
INSERT INTO technologies (name, category) VALUES
('Unity', 'Gaming'), ('Unreal Engine', 'Gaming'),
('Godot', 'Gaming'), ('SDL2', 'Gaming'),
('WebGL', 'Gaming'), ('Three.js', 'Gaming'),
('Phaser', 'Gaming'), ('Blender', 'Gaming'),
('C++', 'Gaming'), ('Lua', 'Gaming');

-- Testing & QA
INSERT INTO technologies (name, category) VALUES
('Jest', 'Testing'), ('Cypress', 'Testing'),
('Playwright', 'Testing'), ('Vitest', 'Testing'),
('Testing Library', 'Testing'), ('Selenium', 'Testing'),
('Postman', 'Testing'), ('k6', 'Testing'),
('JUnit', 'Testing'), ('PyTest', 'Testing');

-- Testing & QA adicionales
INSERT INTO technologies (name, category) VALUES
-- Mobile testing
('Appium', 'Testing'), ('Detox', 'Testing'),
-- API testing
('REST Assured', 'Testing'), ('Insomnia', 'Testing'),
('Newman', 'Testing'),
-- Performance
('JMeter', 'Testing'), ('Gatling', 'Testing'),
-- BDD
('Cucumber', 'Testing'), ('Gherkin', 'Testing'),
-- Visual / accesibilidad
('Percy', 'Testing'), ('Axe', 'Testing'),
-- Gestión de QA
('TestRail', 'Testing'), ('Zephyr', 'Testing'),
('Xray', 'Testing');

-- Design / UX
INSERT INTO technologies (name, category) VALUES
('Figma', 'Design'), ('Sketch', 'Design'),
('Adobe XD', 'Design'), ('Framer', 'Design'),
('Canva', 'Design'), ('Illustrator', 'Design'),
('Photoshop', 'Design'), ('Principle', 'Design'),
('Zeplin', 'Design'), ('InVision', 'Design');

-- Design System
INSERT INTO technologies (name, category) VALUES
('Storybook', 'Design System'), ('Atomic Design', 'Design System'),
('Design Tokens', 'Design System'), ('Chromatic', 'Design System'),
('Bit', 'Design System'), ('Style Dictionary', 'Design System'),
('Theo', 'Design System');
```

---

### `profile_technologies`
Relación muchos a muchos entre perfiles y tecnologías.

```sql
CREATE TABLE profile_technologies (
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  technology_id UUID REFERENCES technologies(id) ON DELETE CASCADE,
  PRIMARY KEY (profile_id, technology_id)
);
```

---

### `projects`
Proyectos destacados del dev (máximo 3 en MVP).

```sql
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,           -- Max 200 chars
  url TEXT,                   -- Link al proyecto o repositorio
  created_at TIMESTAMPTZ DEFAULT now()
);
```

---

### `work_experience`

Historial de experiencia laboral destacada del dev (roles, empresas y fechas).

```sql
CREATE TABLE work_experience (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  company TEXT NOT NULL,
  role TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  is_current BOOLEAN DEFAULT false,
  description TEXT,           -- Max 500 chars
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
ALTER TABLE work_experience ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Experiencia laboral visible para todos"
  ON work_experience FOR SELECT
  USING (true);

CREATE POLICY "Usuario gestiona su experiencia laboral"
  ON work_experience FOR ALL
  USING (
    profile_id IN (
      SELECT id FROM profiles
      WHERE clerk_user_id = current_setting('app.clerk_user_id', true)
    )
  );
```

---

### `feedback`
Reportes de bugs, mejoras y sugerencias enviados por los usuarios desde `/feedback`. No requiere autenticación.

```sql
CREATE TABLE feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL,
    -- Valores: 'bug' | 'mejora' | 'feature'
  title TEXT NOT NULL,                -- Max 100 chars
  description TEXT NOT NULL,          -- Max 500 chars
  page TEXT,
    -- Valores: 'landing' | 'directorio' | 'perfil' | 'ask' | 'registro' | 'otra'
  contact_email TEXT,                 -- Opcional
  name TEXT,                          -- Opcional
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS: inserción pública, lectura solo con service role
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Cualquiera puede enviar feedback"
  ON feedback FOR INSERT
  TO public WITH CHECK (true);
```

---

## Row Level Security (RLS)

Habilitar RLS en todas las tablas para que los usuarios solo puedan editar su propio perfil.

```sql
-- Habilitar RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_technologies ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- Lectura pública de perfiles públicos
CREATE POLICY "Perfiles públicos visibles para todos"
  ON profiles FOR SELECT
  USING (is_public = true);

-- El usuario solo puede editar su propio perfil
CREATE POLICY "Usuario edita su propio perfil"
  ON profiles FOR ALL
  USING (clerk_user_id = current_setting('app.clerk_user_id', true));

-- Lectura pública de tecnologías
CREATE POLICY "Tecnologías visibles para todos"
  ON technologies FOR SELECT
  TO public USING (true);

-- Lectura pública de profile_technologies
CREATE POLICY "Stack de devs visible para todos"
  ON profile_technologies FOR SELECT
  USING (true);

-- Usuario gestiona su propio stack
CREATE POLICY "Usuario gestiona su stack"
  ON profile_technologies FOR ALL
  USING (
    profile_id IN (
      SELECT id FROM profiles
      WHERE clerk_user_id = current_setting('app.clerk_user_id', true)
    )
  );

-- Lectura pública de proyectos
CREATE POLICY "Proyectos visibles para todos"
  ON projects FOR SELECT
  USING (true);

-- Usuario gestiona sus propios proyectos
CREATE POLICY "Usuario gestiona sus proyectos"
  ON projects FOR ALL
  USING (
    profile_id IN (
      SELECT id FROM profiles
      WHERE clerk_user_id = current_setting('app.clerk_user_id', true)
    )
  );
```

---

## Permisos por columna en `profiles`

RLS filtra filas, no columnas: con la anon key se podía leer `email`. Por eso los roles `anon` y `authenticated` solo tienen `SELECT` sobre `id`, `username`, `clerk_user_id` e `is_public`:

```sql
REVOKE ALL ON TABLE public.profiles FROM anon, authenticated;
GRANT SELECT (id, username, clerk_user_id, is_public)
  ON TABLE public.profiles TO anon, authenticated;
```

El resto de columnas se lee en el servidor con `SUPABASE_SERVICE_ROLE_KEY`.

---

## `rate_limits`

Contadores de ventana fija para limitar peticiones. Solo accede el servidor (service role). Ejecutar a mano en el SQL Editor de Supabase; el script se puede repetir.

```sql
create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count int not null default 0,
  primary key (key, window_start)
);

create index if not exists rate_limits_window_start_idx
  on public.rate_limits (window_start);

-- RLS sin políticas: nadie accede salvo service_role
alter table public.rate_limits enable row level security;

revoke all on table public.rate_limits from public, anon, authenticated;
grant select, insert, update, delete on table public.rate_limits to service_role;

create or replace function public.check_rate_limit(
  p_key text,
  p_limit int,
  p_window_seconds int
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_window_start timestamptz;
  v_count int;
begin
  -- Inicio de la ventana actual, alineado con el epoch (UTC)
  v_window_start := pg_catalog.to_timestamp(
    pg_catalog.floor(extract(epoch from pg_catalog.now()) / p_window_seconds)
    * p_window_seconds
  );

  -- Incremento atómico
  insert into public.rate_limits as r (key, window_start, count)
  values (p_key, v_window_start, 1)
  on conflict (key, window_start) do update set count = r.count + 1
  returning r.count into v_count;

  -- Limpieza de ventanas antiguas
  delete from public.rate_limits
  where window_start < pg_catalog.now() - interval '2 days';

  return v_count <= p_limit;
end;
$$;

revoke execute on function public.check_rate_limit(text, int, int)
  from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, int, int)
  to service_role;
```

La ventana diaria se reinicia a las 00:00 UTC (19:00 en Ecuador).

---

## Queries más usadas

### Obtener todos los perfiles para el directorio
```sql
SELECT
  p.id, p.username, p.full_name, p.avatar_url,
  p.city, p.bio, p.years_experience, p.availability,
  p.github_url, p.linkedin_url, p.portfolio_url,
  ARRAY_AGG(t.name ORDER BY t.name) AS technologies
FROM profiles p
LEFT JOIN profile_technologies pt ON p.id = pt.profile_id
LEFT JOIN technologies t ON pt.technology_id = t.id
WHERE p.is_public = true
GROUP BY p.id
ORDER BY p.created_at DESC;
```

### Stats para el landing y para la IA
```sql
-- Total devs
SELECT COUNT(*) FROM profiles WHERE is_public = true;

-- Top ciudades
SELECT city, COUNT(*) as total
FROM profiles WHERE is_public = true
GROUP BY city ORDER BY total DESC LIMIT 5;

-- Top tecnologías
SELECT t.name, COUNT(*) as total
FROM profile_technologies pt
JOIN technologies t ON pt.technology_id = t.id
JOIN profiles p ON pt.profile_id = p.id
WHERE p.is_public = true
GROUP BY t.name ORDER BY total DESC LIMIT 10;

-- Distribución de disponibilidad
SELECT availability, COUNT(*) as total
FROM profiles WHERE is_public = true
GROUP BY availability;
```

### Filtrar por rol / categoría (directorio)

El filtro por categoría **no requiere campo adicional en `profiles`**. Se resuelve via JOIN en `profile_technologies`:

```sql
-- Devs con al menos una tecnología de categoría 'Frontend'
SELECT DISTINCT p.*
FROM profiles p
JOIN profile_technologies pt ON p.id = pt.profile_id
JOIN technologies t ON pt.technology_id = t.id
WHERE p.is_public = true
  AND t.category = 'Frontend';
```

En el cliente (Supabase JS), esto se implementa filtrando directamente sobre los datos ya cargados:
```typescript
profile.technologies.some((t) => t.category === selectedCategory)
```

Categorías disponibles: `'Frontend' | 'Backend' | 'Mobile' | 'DevOps' | 'Data' | 'Testing' | 'Gaming' | 'Other'`
