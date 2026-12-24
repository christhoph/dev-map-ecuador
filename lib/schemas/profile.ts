import { z } from 'zod'

import {
  CITIES_ECUADOR,
  MAX_PROJECTS,
  MAX_WORK_EXPERIENCE,
  MAX_BIO_CHARS,
  MAX_PROJECT_DESC_CHARS,
  MAX_WORK_EXP_DESC_CHARS,
  MIN_USERNAME_LENGTH,
  MAX_USERNAME_LENGTH,
  MAX_FULL_NAME_CHARS,
  MAX_PROJECT_NAME_CHARS,
  MAX_COMPANY_CHARS,
  MAX_ROLE_CHARS,
  MAX_URL_CHARS,
  MAX_TECHNOLOGIES,
} from '@/lib/constants'

// Schema compartido entre el formulario y la server action

const URL_MESSAGE = 'Debe ser una URL válida (http o https)'

const urlOrEmpty = z.union(
  [
    z
      .url({ protocol: /^https?$/, error: URL_MESSAGE })
      .max(MAX_URL_CHARS, `La URL admite máximo ${MAX_URL_CHARS} caracteres`),
    z.literal(''),
  ],
  { error: URL_MESSAGE }
)

// AAAA-MM (input type="month") o AAAA-MM-DD
const DATE_MESSAGE = 'Usa una fecha con formato AAAA-MM'

const dateValue = z.union(
  [z.string().regex(/^[1-9]\d{3}-(0[1-9]|1[0-2])$/), z.iso.date()],
  { error: DATE_MESSAGE }
)

export const projectSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .min(1, 'Nombre requerido')
    .max(MAX_PROJECT_NAME_CHARS, `Máximo ${MAX_PROJECT_NAME_CHARS} caracteres`),
  description: z
    .string()
    .max(MAX_PROJECT_DESC_CHARS, `Máximo ${MAX_PROJECT_DESC_CHARS} caracteres`)
    .optional(),
  url: urlOrEmpty.optional(),
})

export const workExperienceSchema = z
  .object({
    id: z.string().optional(),
    company: z
      .string()
      .min(1, 'Empresa requerida')
      .max(MAX_COMPANY_CHARS, `Máximo ${MAX_COMPANY_CHARS} caracteres`),
    role: z
      .string()
      .min(1, 'Rol requerido')
      .max(MAX_ROLE_CHARS, `Máximo ${MAX_ROLE_CHARS} caracteres`),
    is_current: z.boolean(),
    start_date: z.string().min(1, 'Fecha de inicio requerida').pipe(dateValue),
    end_date: z.union([dateValue, z.literal('')], { error: DATE_MESSAGE }).optional(),
    description: z
      .string()
      .max(MAX_WORK_EXP_DESC_CHARS, `Máximo ${MAX_WORK_EXP_DESC_CHARS} caracteres`)
      .optional(),
  })
  .superRefine((val, ctx) => {
    if (!val.is_current && val.end_date && val.start_date && val.end_date <= val.start_date) {
      ctx.addIssue({
        code: 'custom',
        message: 'La fecha fin debe ser posterior a la fecha de inicio',
        path: ['end_date'],
      })
    }
  })

export const profileSchema = z.object({
  username: z
    .string()
    .min(MIN_USERNAME_LENGTH, `Mínimo ${MIN_USERNAME_LENGTH} caracteres`)
    .max(MAX_USERNAME_LENGTH, `Máximo ${MAX_USERNAME_LENGTH} caracteres`)
    .regex(/^[a-z0-9-]+$/, 'Solo letras minúsculas, números y guiones'),
  full_name: z
    .string()
    .min(2, 'Nombre requerido')
    .max(MAX_FULL_NAME_CHARS, `Máximo ${MAX_FULL_NAME_CHARS} caracteres`),
  city: z
    .string()
    .min(1, 'Ciudad requerida')
    .refine((city) => (CITIES_ECUADOR as readonly string[]).includes(city), 'Ciudad no válida'),
  bio: z.string().max(MAX_BIO_CHARS, `Máximo ${MAX_BIO_CHARS} caracteres`).optional(),
  years_experience: z
    .number()
    .int('Debe ser un número entero')
    .min(0, 'Mínimo 0')
    .max(40, 'Máximo 40')
    .optional(),
  availability: z.enum([
    'empleado',
    'freelance',
    'buscando_empleo',
    'abierto_oportunidades',
  ] as const),
  github_url: urlOrEmpty.optional(),
  linkedin_url: urlOrEmpty.optional(),
  portfolio_url: urlOrEmpty.optional(),
  avatar_url: urlOrEmpty.optional(),
  technologies: z
    .array(z.guid('Tecnología no válida'))
    .min(1, 'Selecciona al menos una tecnología')
    .max(MAX_TECHNOLOGIES, `Máximo ${MAX_TECHNOLOGIES} tecnologías`)
    .refine((ids) => new Set(ids).size === ids.length, 'Hay tecnologías repetidas'),
  projects: z.array(projectSchema).max(MAX_PROJECTS, `Máximo ${MAX_PROJECTS} proyectos`),
  work_experience: z
    .array(workExperienceSchema)
    .max(MAX_WORK_EXPERIENCE, `Máximo ${MAX_WORK_EXPERIENCE} experiencias`),
})

export type ProfileFormData = z.infer<typeof profileSchema>
