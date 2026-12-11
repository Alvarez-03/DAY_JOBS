import { precacheAndRoute } from 'workbox-precaching'

precacheAndRoute(self.__WB_MANIFEST)

self.addEventListener('push', (event) => {
  let payload = {
    title: '¿Has ido a trabajar hoy?',
    body: 'Toca Sí o No para registrar tu día.',
    date: new Date().toISOString().slice(0, 10)
  }

  if (event.data) {
    try {
      payload = { ...payload, ...event.data.json() }
    } catch {
      payload.body = event.data.text()
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: `work-check-${payload.date}`,
      renotify: true,
      data: { date: payload.date },
      actions: [
        { action: 'yes', title: 'Sí' },
        { action: 'no', title: 'No' }
      ]
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const action = event.action
  const workDate = event.notification.data?.date || new Date().toISOString().slice(0, 10)

  const targetUrl = new URL('/', self.location.origin)
  targetUrl.searchParams.set('date', workDate)
  if (action === 'yes' || action === 'no') {
    targetUrl.searchParams.set('answer', action)
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(targetUrl.toString())
          return client.focus()
        }
      }
      return self.clients.openWindow?.(targetUrl.toString())
    })
  )
})