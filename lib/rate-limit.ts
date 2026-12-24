import 'server-only'

import { createServiceRoleClient } from '@/lib/supabase/server'

interface RateLimitRule {
  key: string
  limit: number
  windowSeconds: number
}

interface RateLimitResult {
  allowed: boolean
  /** Segundos hasta que termina la ventana actual */
  retryAfter: number
}

// Ventana fija, alineada con la función SQL check_rate_limit (ver docs/DATA_MODEL.md)
export async function checkRateLimit({
  key,
  limit,
  windowSeconds,
}: RateLimitRule): Promise<RateLimitResult> {
  const retryAfter = windowSeconds - (Math.floor(Date.now() / 1000) % windowSeconds)

  try {
    const supabase = createServiceRoleClient()
    const { data, error } = await supabase.rpc('check_rate_limit', {
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    })

    if (error) throw error

    return { allowed: data !== false, retryAfter }
  } catch (err) {
    // Fail-open: si la RPC falla o aún no existe, se permite la petición
    // para que un problema del límite no deje la app sin servicio
    console.error('[rate-limit] No se pudo comprobar el límite:', err)
    return { allowed: true, retryAfter }
  }
}
