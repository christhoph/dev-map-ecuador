import { cache, type ElementType } from 'react'
import { notFound } from 'next/navigation'
import { auth } from '@clerk/nextjs/server'
import Link from 'next/link'
import type { Metadata } from 'next'
import {
  Globe, MapPin, Briefcase, Pencil, ExternalLink, Link2,
  Monitor, Server, Smartphone, Cloud, Database, FlaskConical,
  Palette, Layers, Gamepad2, Code2,
} from 'lucide-react'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

import { createServiceRoleClient } from '@/lib/supabase/server'
import { AVAILABILITY_LABELS, AVAILABILITY_COLORS } from '@/lib/constants'
import { getInitials, formatDateRange, cn } from '@/lib/utils'
import type { TechCategory, Availability } from '@/types'

// ─── Tipos locales ────────────────────────────────────────────────────────────

interface ProfileRow {
  id: string
  username: string
  full_name: string
  avatar_url: string | null
  city: string
  bio: string | null
  years_experience: number | null
  availability: string
  github_url: string | null
  linkedin_url: string | null
  portfolio_url: string | null
  is_public: boolean
  created_at: string
  clerk_user_id: string
  profile_technologies: {
    technologies: {
      id: string
      name: string
      category: string
    } | null
  }[]
  projects: {
    id: string
    name: string
    description: string | null
    url: string | null
  }[]
  work_experience: {
    id: string
    company: string
    role: string
    start_date: string
    end_date: string | null
    is_current: boolean
    description: string | null
  }[]
}

interface PageProps {
  params: Promise<{ username: string }>
}

const TECH_CATEGORY_ORDER: TechCategory[] = [
  'Frontend',
  'Backend',
  'Mobile',
  'Design',
  'Design System',
  'DevOps',
  'Data',
  'Gaming',
  'Testing',
  'Other',
]

const CATEGORY_ICONS: Record<TechCategory, ElementType> = {
  Frontend: Monitor,
  Backend: Server,
  Mobile: Smartphone,
  DevOps: Cloud,
  Data: Database,
  Testing: FlaskConical,
  Design: Palette,
  'Design System': Layers,
  Gaming: Gamepad2,
  Other: Code2,
}

// ─── Datos ────────────────────────────────────────────────────────────────────

// cache() comparte la consulta entre generateMetadata y la página
const getProfile = cache(async (username: string) => {
  const supabase = createServiceRoleClient()

  const { data, error } = await supabase
    .from('profiles')
    .select(
      `
      id, username, full_name, avatar_url, city, bio,
      years_experience, availability, github_url, linkedin_url,
      portfolio_url, is_public, created_at, clerk_user_id,
      profile_technologies(
        technologies(id, name, category)
      ),
      projects(id, name, description, url),
      work_experience(id, company, role, start_date, end_date, is_current, description)
    `
    )
    .eq('username', username)
    .maybeSingle()

  // Un fallo de consulta no es un 404
  if (error) {
    throw new Error('No se pudo cargar el perfil')
  }

  return data
})

// ─── generateMetadata ─────────────────────────────────────────────────────────

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { username } = await params
  const data = await getProfile(username)

  if (!data) {
    return { title: 'Perfil no encontrado' }
  }

  // Perfil oculto: sin datos del perfil en los metadatos
  if (!data.is_public) {
    return { title: 'Perfil no disponible', robots: { index: false } }
  }

  const firstTech = (data.profile_technologies as unknown as { technologies: { name: string } | null }[])?.[0]?.technologies?.name
  const availabilityLabel = AVAILABILITY_LABELS[data.availability as Availability] ?? String(data.availability)
  const description =
    data.bio ??
    `Desarrollador${firstTech ? ` ${firstTech}` : ''} en ${data.city}. Disponibilidad: ${availabilityLabel}.`

  const ogImage = data.avatar_url
    ? { url: data.avatar_url, alt: data.full_name }
    : { url: '/og', width: 1200, height: 630, alt: 'DevMap Ecuador' }

  return {
    title: `${data.full_name} (@${username})`,
    description,
    openGraph: {
      title: data.full_name,
      description,
      type: 'profile',
      images: [ogImage],
      url: `${process.env.NEXT_PUBLIC_APP_URL}/devs/${username}`,
    },
    twitter: {
      card: 'summary_large_image',
      title: data.full_name,
      description,
      images: [ogImage.url],
    },
  }
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default async function DevProfilePage({ params }: PageProps) {
  const { username } = await params
  const [{ userId }, profile] = await Promise.all([auth(), getProfile(username)])

  if (!profile) {
    notFound()
  }

  // Perfil privado
  if (!profile.is_public) {
    return (
      <main className="container mx-auto max-w-2xl py-20 px-4 text-center">
        <h1 className="text-2xl font-bold">Perfil no disponible</h1>
        <p className="mt-2 text-muted-foreground">
          Este perfil ha sido configurado como privado.
        </p>
        <Link href="/devs" className={cn(buttonVariants(), 'mt-6')}>
          Ver directorio
        </Link>
      </main>
    )
  }

  const profileData = profile as unknown as ProfileRow
  const isOwner = userId === profileData.clerk_user_id
  const availability = profileData.availability as Availability

  // Transformar tecnologías
  const technologies = profileData.profile_technologies
    .map((pt) => pt.technologies)
    .filter((t): t is NonNullable<typeof t> => t !== null)

  // Agrupar tecnologías por categoría
  const techsByCategory = TECH_CATEGORY_ORDER.reduce<
    Partial<Record<TechCategory, typeof technologies>>
  >((acc, category) => {
    const group = technologies.filter((t) => (t.category as TechCategory) === category)
    if (group.length > 0) acc[category] = group
    return acc
  }, {})

  const hasLinks =
    profileData.github_url || profileData.linkedin_url || profileData.portfolio_url

  return (
    <main className="container mx-auto max-w-3xl py-10 px-4 space-y-8 min-h-[calc(100dvh-10rem)]">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <section className="flex flex-col sm:flex-row gap-6 items-start">
        <Avatar className="h-24 w-24 shrink-0 ring-2 ring-border">
          <AvatarImage src={profileData.avatar_url ?? undefined} alt={profileData.full_name} />
          <AvatarFallback className="text-2xl font-semibold bg-primary/10 text-primary">
            {getInitials(profileData.full_name)}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-indigo-600 to-blue-500 bg-clip-text text-transparent">{profileData.full_name}</h1>
              <p className="text-indigo-500 text-sm">@{profileData.username}</p>
            </div>
            {isOwner && (
              <Link
                href="/register"
                className={cn(buttonVariants({ size: 'sm' }), 'bg-indigo-600 hover:bg-indigo-700 text-white')}
              >
                <Pencil className="h-3.5 w-3.5 mr-1.5" />
                Editar perfil
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3">
            <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" />
              {profileData.city}
            </span>

            {profileData.years_experience != null && (
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Briefcase className="h-3.5 w-3.5" />
                {profileData.years_experience}{' '}
                {profileData.years_experience === 1 ? 'año' : 'años'} de experiencia
              </span>
            )}

            <span
              className={cn(
                'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                AVAILABILITY_COLORS[availability]
              )}
            >
              {AVAILABILITY_LABELS[availability]}
            </span>
          </div>

          {hasLinks && (
            <div className="flex items-center gap-3 mt-3">
              {profileData.github_url && (
                <a
                  href={profileData.github_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-indigo-600 transition-colors"
                >
                  <Link2 className="h-4 w-4" />
                  GitHub
                </a>
              )}
              {profileData.linkedin_url && (
                <a
                  href={profileData.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-indigo-600 transition-colors"
                >
                  <Link2 className="h-4 w-4" />
                  LinkedIn
                </a>
              )}
              {profileData.portfolio_url && (
                <a
                  href={profileData.portfolio_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-indigo-600 transition-colors"
                >
                  <Globe className="h-4 w-4" />
                  Portfolio
                </a>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ── Bio ────────────────────────────────────────────────────────────── */}
      {profileData.bio && (
        <section>
          <h2 className="text-lg font-semibold mb-2">Sobre mí</h2>
          <p className="text-muted-foreground leading-relaxed">{profileData.bio}</p>
        </section>
      )}

      {/* ── Stack tecnológico ──────────────────────────────────────────────── */}
      {technologies.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-4">Stack tecnológico</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.entries(techsByCategory).map(([category, techs]) => {
              const Icon = CATEGORY_ICONS[category as TechCategory] ?? Code2
              return (
                <div
                  key={category}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-4"
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 uppercase tracking-wide mb-2">
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    {category}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {techs!.map((tech) => (
                      <span
                        key={tech.id}
                        className="bg-white border border-slate-200 text-slate-700 text-xs rounded-full px-2.5 py-1"
                      >
                        {tech.name}
                      </span>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* ── Experiencia laboral ────────────────────────────────────────────── */}
      {profileData.work_experience.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-4">Experiencia laboral</h2>
          <div className="space-y-4">
            {[...profileData.work_experience]
              .sort((a, b) => b.start_date.localeCompare(a.start_date))
              .map((w) => (
                <div key={w.id} className="flex gap-4 border-l-4 border-indigo-200 pl-4">
                  <Briefcase className="h-4 w-4 text-indigo-500 mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-800">{w.role}</p>
                      {w.is_current && (
                        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                          Actual
                        </span>
                      )}
                    </div>
                    <p className="text-slate-600">{w.company}</p>
                    <p className="text-sm text-slate-400 mt-0.5">
                      {formatDateRange(w.start_date, w.end_date ?? undefined, w.is_current)}
                    </p>
                    {w.description && (
                      <p className="mt-1 text-sm text-slate-500 leading-relaxed">{w.description}</p>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* ── Proyectos destacados ───────────────────────────────────────────── */}
      {profileData.projects.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-4">Proyectos destacados</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {profileData.projects.map((project) => (
              <Card key={project.id} className="flex flex-col border-l-4 border-l-indigo-500">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-start justify-between gap-2">
                    <span>{project.name}</span>
                    {project.url && (
                      <a
                        href={project.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
                        aria-label={`Ver ${project.name}`}
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </CardTitle>
                  {project.description && (
                    <CardDescription className="text-sm leading-relaxed">
                      {project.description}
                    </CardDescription>
                  )}
                </CardHeader>
                {project.url && (
                  <CardContent className="pt-0 mt-auto">
                    <a
                      href={project.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline truncate block"
                    >
                      {project.url}
                    </a>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* ── Back link ──────────────────────────────────────────────────────── */}
      <div className="pt-4 border-t">
        <Link href="/devs" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}>
          ← Ver todos los devs
        </Link>
      </div>
    </main>
  )
}
