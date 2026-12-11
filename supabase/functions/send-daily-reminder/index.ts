import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY')!
const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY')!
const vapidSubject =
  Deno.env.get('VAPID_SUBJECT') || 'mailto:alvareztigreros2006@gmail.com'

webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey)

const supabase = createClient(supabaseUrl, serviceRoleKey)

Deno.serve(async () => {
  try {
    // Fecha actual ajustada a hora de Colombia (America/Bogota)
    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota',
    }).format(new Date())

    // 1. Usuarios que ya registraron hoy
    const { data: todayLogs, error: logsError } = await supabase
      .from('work_logs')
      .select('user_id')
      .eq('work_date', today)

    if (logsError) {
      return new Response(JSON.stringify({ error: logsError.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const answeredUserIds = new Set(
      (todayLogs || []).map((row) => row.user_id).filter(Boolean)
    )

    // 2. Suscripciones push registradas en todos los dispositivos
    const { data: subscriptions, error: subsError } = await supabase
      .from('push_subscriptions')
      .select('id, user_id, endpoint, p256dh, auth, device_name')

    if (subsError) {
      return new Response(JSON.stringify({ error: subsError.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const payload = JSON.stringify({
      title: '¿Has ido a trabajar hoy?',
      body: 'Toca Sí o No para registrar tu día.',
      date: today,
    })

    let sent = 0
    let skippedAnswered = 0
    let removed = 0

    for (const sub of subscriptions || []) {
      if (sub.user_id && answeredUserIds.has(sub.user_id)) {
        skippedAnswered++
        continue
      }

      const pushSubscription = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth,
        },
      }

      try {
        await webpush.sendNotification(pushSubscription, payload)
        sent++
      } catch (err: any) {
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          await supabase.from('push_subscriptions').delete().eq('id', sub.id)
          removed++
        } else {
          console.error(
            `Error enviando push (${sub.device_name || sub.id}):`,
            err
          )
        }
      }
    }

    return new Response(
      JSON.stringify({ ok: true, today, sent, skippedAnswered, removed }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err?.message || 'Error inesperado' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
})