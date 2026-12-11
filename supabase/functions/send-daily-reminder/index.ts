import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY')!
const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY')!
const vapidSubject = Deno.env.get('VAPID_SUBJECT') || 'mailto:alvareztigreros2006@gmail.com.com'

webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey)

const supabase = createClient(supabaseUrl, serviceRoleKey)

Deno.serve(async () => {
  try {
    const { data: subscriptions, error } = await supabase
      .from('push_subscriptions')
      .select('*')

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // Fecha actual ajustada a hora de Colombia (America/Bogota)
    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota'
    }).format(new Date())

    const payload = JSON.stringify({
      title: '¿Has ido a trabajar hoy?',
      body: 'Toca Sí o No para registrar tu día.',
      date: today
    })

    let sent = 0
    let removed = 0

    for (const sub of subscriptions || []) {
      const pushSubscription = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth
        }
      }

      try {
        await webpush.sendNotification(pushSubscription, payload)
        sent++
      } catch (err: any) {
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          await supabase.from('push_subscriptions').delete().eq('id', sub.id)
          removed++
        } else {
          console.error('Error enviando push:', err)
        }
      }
    }

    return new Response(JSON.stringify({ ok: true, sent, removed }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message || 'Error inesperado' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
})
