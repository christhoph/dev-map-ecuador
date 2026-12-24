'use client'

import { useUser } from '@clerk/nextjs'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

// Usernames ya resueltos, por id de usuario de Clerk
export const profileCache = new Map<string, string>()

// Consultas en vuelo: Nav y CTA montan el hook a la vez y comparten la promesa
const pendingRequests = new Map<string, Promise<string | null>>()

async function queryUsername(userId: string): Promise<string | null> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('profiles')
    .select('username')
    .eq('clerk_user_id', userId)
    .maybeSingle()

  if (error) {
    throw new Error('No se pudo consultar el perfil')
  }

  const row = data as { username: string } | null
  return row?.username ?? null
}

function fetchUsername(userId: string): Promise<string | null> {
  const cached = profileCache.get(userId)
  if (cached) return Promise.resolve(cached)

  let request = pendingRequests.get(userId)
  if (!request) {
    // Solo se cachean los perfiles encontrados: el usuario puede crearlo después
    request = queryUsername(userId)
      .then((username) => {
        if (username) profileCache.set(userId, username)
        return username
      })
      .finally(() => pendingRequests.delete(userId))
    pendingRequests.set(userId, request)
  }
  return request
}

interface ProfileResult {
  userId: string
  username: string | null
  hasError: boolean
}

export function useProfileLink() {
  const { user, isLoaded } = useUser()
  const userId = user?.id
  const [result, setResult] = useState<ProfileResult | null>(null)

  useEffect(() => {
    if (!userId) return

    let isActive = true
    fetchUsername(userId).then(
      (username) => {
        if (isActive) setResult({ userId, username, hasError: false })
      },
      () => {
        if (isActive) setResult({ userId, username: null, hasError: true })
      }
    )

    return () => {
      isActive = false
    }
  }, [userId])

  // Solo vale el resultado del usuario actual
  const current = userId && result?.userId === userId ? result : null
  const username = current?.username ?? null

  return {
    username,
    profileUrl: username ? `/devs/${username}` : '/register',
    isLoading: !isLoaded || (!!userId && !current),
    hasError: current?.hasError ?? false,
  }
}
