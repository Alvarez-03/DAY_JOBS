import { supabase } from './supabase'

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export function getTodayLocalDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export async function subscribeDeviceToPush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw new Error('Este navegador no soporta notificaciones Push.')
  }

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    throw new Error('Permiso de notificaciones denegado.')
  }

  const registration = await navigator.serviceWorker.ready
  const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY

  let subscription = await registration.pushManager.getSubscription()
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey)
    })
  }

  const json = subscription.toJSON()
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Bogota'

  const { error } = await supabase
    .from('push_subscriptions')
    .upsert(
      {
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
        timezone
      },
      { onConflict: 'endpoint' }
    )

  if (error) throw error
  return subscription
}

export async function saveWorkLog(worked, workDate = getTodayLocalDate()) {
  const { data, error } = await supabase
    .from('work_logs')
    .upsert({ work_date: workDate, worked }, { onConflict: 'work_date' })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function checkDeviceSubscription() {
  if (
    typeof window === 'undefined' ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    typeof Notification === 'undefined'
  ) {
    return { subscribed: false, permission: 'default' }
  }

  const permission = Notification.permission
  if (permission !== 'granted') {
    return { subscribed: false, permission }
  }

  const registration = await navigator.serviceWorker.ready
  const subscription = await registration.pushManager.getSubscription()

  if (!subscription) {
    return { subscribed: false, permission }
  }

  const json = subscription.toJSON()
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Bogota'

  // Asegura que la suscripción exista en Supabase sin duplicar
  const { error } = await supabase
    .from('push_subscriptions')
    .upsert(
      {
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
        timezone
      },
      { onConflict: 'endpoint' }
    )

  if (error) {
    console.warn('No se pudo sincronizar suscripción con Supabase:', error.message)
  }

  return { subscribed: true, permission }
}