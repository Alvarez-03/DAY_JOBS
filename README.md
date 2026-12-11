# DAY_JOBS

Aplicación Web Progresiva (PWA) personal diseñada para llevar el control diario de días trabajados de forma rápida desde el celular. Cada día a las **8:00 a. m.** envía una notificación Web Push preguntando *"¿Has ido a trabajar hoy?"* con acciones directas (**Sí** / **No**) para registrar la asistencia en un solo toque.

---

## Características

- **Notificaciones Push diarias a las 8:00 a. m.** mediante Web Push (VAPID), Supabase Edge Functions y `pg_cron`.
- **Respuesta rápida (Sí / No):** Registro inmediato desde la notificación o directamente desde la interfaz principal.
- **Instalable como PWA:** Funciona como aplicación independiente en Android y iOS (añadiéndola a la pantalla de inicio).
- **Historial reciente:** Visualización de los últimos 30 días registrados y conteo total de días trabajados.
- **Sincronización en tiempo real:** Almacenamiento persistente en PostgreSQL con Supabase.

---

## Stack Tecnológico

- **Frontend:** Vue 3 (`<script setup>`), Vite, Tailwind CSS, Lucide Icons
- **PWA & Push:** `vite-plugin-pwa`, Service Worker personalizado (`Workbox`), Web Push API (VAPID)
- **Backend & Base de datos:** Supabase (PostgreSQL, Edge Functions en Deno, `pg_cron`, `pg_net`)

---

## Estructura del Proyecto

```text
DAY_JOBS/
├── public/
│   ├── pwa-192x192.png
│   └── pwa-512x512.png
├── src/
│   ├── lib/
│   │   ├── push.js          # Suscripción Web Push y registro de días
│   │   └── supabase.js      # Cliente de Supabase
│   ├── App.vue              # Interfaz principal y manejo de respuestas
│   ├── main.js
│   ├── style.css
│   └── sw.js                # Service Worker para eventos push y clics
├── supabase/
│   └── functions/
│       └── send-daily-reminder/
│           └── index.ts     # Edge Function que envía el push diario
├── .env.example
├── vite.config.js
└── package.json
