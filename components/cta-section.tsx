'use client'

import Link from 'next/link'
import { useAuth } from '@clerk/nextjs'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ShareButton } from '@/components/share-button'
import { useProfileLink } from '@/hooks/use-profile-link'

export function CTASection() {
  const { isLoaded, isSignedIn } = useAuth()
  const { username, isLoading, hasError } = useProfileLink()

  // La variante anónima (la del HTML cacheado) cubre también carga y errores
  if (isSignedIn && username) {
    return (
      <section className="bg-indigo-600 py-20">
        <div className="container mx-auto max-w-6xl px-4 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white">
            ¡Gracias por ser parte del mapa!
          </h2>
          <p className="mx-auto mt-3 max-w-md text-indigo-200">
            Comparte tu perfil con tu red y ayuda a crecer el ecosistema tech
            ecuatoriano.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={`/devs/${username}`}
              className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
            >
              Ver mi perfil
            </Link>
            <ShareButton username={username} />
          </div>
        </div>
      </section>
    )
  }

  if (isLoaded && isSignedIn && !isLoading && !hasError) {
    return (
      <section className="bg-indigo-600 py-20">
        <div className="container mx-auto max-w-6xl px-4 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white">
            Ya casi estás en el mapa
          </h2>
          <p className="mx-auto mt-3 max-w-md text-indigo-200">
            Completa tu perfil para aparecer en el directorio y ser visible en
            el ecosistema tech ecuatoriano.
          </p>
          <div className="mt-8">
            <Link
              href="/register"
              className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
            >
              Completar mi perfil
            </Link>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="bg-indigo-600 py-20">
      <div className="container mx-auto max-w-6xl px-4 text-center">
        <h2 className="text-3xl font-bold tracking-tight text-white">
          ¿Eres dev ecuatoriano?
        </h2>
        <p className="mx-auto mt-3 max-w-md text-indigo-200">
          Súmate al mapa. Crea tu perfil gratuito y forma parte del directorio
          del talento tech ecuatoriano.
        </p>
        <div className="mt-8">
          <Link
            href="/register"
            className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
          >
            Crear mi perfil gratis
          </Link>
        </div>
      </div>
    </section>
  )
}
