import { supabase } from './supabase'

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)))
}

export function getDeviceInfo() {
  const ua = navigator.userAgent
  if (/android/i.test(ua)) return { name: 'Teléfono Android', type: 'mobile' }
  if (/iPad|iPhone|iPod/.test(ua)) return { name: 'iPhone / iPad', type: 'mobile' }
  if (/Windows/i.test(ua)) return { name: 'PC Windows', type: 'desktop' }
  if (/Macintosh/i.test(ua)) return { name: 'Mac', type: 'desktop' }
  if (/Linux/i.test(ua)) return { name: 'PC Linux', type: 'desktop' }
  return { name: 'Navegador Web', type: 'desktop' }
}

export function getTodayLocalDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export async function subscribeDeviceToPush(customName = null) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw new Error('Este navegador no soporta notificaciones Push.')
  }

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Debes iniciar sesión primero.')

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    throw new Error('Permiso de notificaciones denegado.')
  }

  const registration = await navigator.serviceWorker.ready
  let subscription = await registration.pushManager.getSubscription()

  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    })
  }

  const subJson = subscription.toJSON()
  const device = getDeviceInfo()

  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      user_id: user.id,
      endpoint: subJson.endpoint,
      p256dh: subJson.keys.p256dh,
      auth: subJson.keys.auth,
      device_name: customName || device.name,
      device_type: device.type,
      last_active_at: new Date().toISOString(),
    },
    { onConflict: 'endpoint' }
  )

  if (error) throw new Error('No se pudo guardar el dispositivo: ' + error.message)
  return subscription
}

export async function checkDeviceSubscription() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return { subscribed: false, permission: 'unsupported', endpoint: null }
  }
  const permission = Notification.permission
  if (permission !== 'granted') {
    return { subscribed: false, permission, endpoint: null }
  }
  const registration = await navigator.serviceWorker.ready
  const subscription = await registration.pushManager.getSubscription()
  return {
    subscribed: Boolean(subscription),
    permission,
    endpoint: subscription?.endpoint || null,
  }
}

export async function getUserDevices() {
  const { data, error } = await supabase
    .from('push_subscriptions')
    .select('id, device_name, device_type, endpoint, last_active_at')
    .order('last_active_at', { ascending: false })

  if (error) throw error
  return data || []
}

export async function removeUserDevice(id, isCurrentDevice = false) {
  if (isCurrentDevice && 'serviceWorker' in navigator) {
    const reg = await navigator.serviceWorker.ready
    const sub = await reg.pushManager.getSubscription()
    if (sub) await sub.unsubscribe()
  }

  const { error } = await supabase.from('push_subscriptions').delete().eq('id', id)
  if (error) throw error
}

export async function saveWorkLog(worked, workDate = getTodayLocalDate()) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesión no iniciada.')

  const { error } = await supabase.from('work_logs').upsert(
    {
      user_id: user.id,
      work_date: workDate,
      worked: Boolean(worked),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,work_date' }
  )

  if (error) throw new Error(error.message)
}