import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'

import { AskChat } from '@/components/ask-chat'
import { buttonVariants } from '@/components/ui/button'
import { ASK_ENABLED } from '@/lib/constants'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Pregunta a la IA',
  description: ASK_ENABLED
    ? 'Pregúntale a nuestra IA sobre el ecosistema tech ecuatoriano. Datos reales del directorio de devs.'
    : 'El chat de DevMap Ecuador no está disponible por ahora.',
  robots: ASK_ENABLED ? undefined : { index: false },
}

export default function AskPage() {
  if (!ASK_ENABLED) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-indigo-600 to-blue-500 bg-clip-text text-transparent">
          Pregúntale a la IA
        </h1>
        <p className="mt-2 text-sm text-slate-500">El chat no está disponible por ahora</p>
        <Link href="/devs" className={cn(buttonVariants({ size: 'sm' }), 'mt-5')}>
          Explorar el directorio
        </Link>
      </main>
    )
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      <div className="border-b px-4 py-4">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-indigo-600 to-blue-500 bg-clip-text text-transparent">
            Pregúntale a la IA
          </h1>
          <p className="text-sm text-slate-500">
            Accede a datos reales del ecosistema tech ecuatoriano
          </p>
        </div>
      </div>

      <Suspense fallback={<div className="flex-1" />}>
        <AskChat />
      </Suspense>
    </div>
  )
}
