<script setup>
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue3-toastify'
import { Bell, Check } from 'lucide-vue-next'
import { subscribeDeviceToPush, checkDeviceSubscription } from '../lib/push'

const subscribing = ref(false)
const checkingSubscription = ref(true)
const isDeviceSubscribed = ref(false)
const permissionState = ref(
  typeof Notification !== 'undefined' ? Notification.permission : 'default'
)

const permissionLabel = computed(() => {
  if (permissionState.value === 'granted') return 'Permiso concedido'
  if (permissionState.value === 'denied') return 'Permiso bloqueado en el navegador'
  if (permissionState.value === 'unsupported') return 'Este navegador no admite notificaciones'
  return 'Permiso pendiente'
})

async function refreshSubscription() {
  checkingSubscription.value = true
  permissionState.value = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'

  try {
    const status = await checkDeviceSubscription()
    if (typeof status === 'object' && status !== null) {
      isDeviceSubscribed.value = Boolean(status.subscribed)
      if (status.permission) permissionState.value = status.permission
    } else {
      isDeviceSubscribed.value = Boolean(status)
    }
  } catch {
    isDeviceSubscribed.value = false
  } finally {
    checkingSubscription.value = false
  }
}

async function handleSubscribe() {
  if (subscribing.value) return
  subscribing.value = true

  try {
    await subscribeDeviceToPush()
    isDeviceSubscribed.value = true
    permissionState.value = typeof Notification !== 'undefined' ? Notification.permission : 'granted'
    toast.success('Notificaciones activadas en este dispositivo')
  } catch (e) {
    isDeviceSubscribed.value = false
    toast.error(e?.message || 'No se pudieron activar las notificaciones')
  } finally {
    subscribing.value = false
    await refreshSubscription()
  }
}

onMounted(refreshSubscription)
</script>

<template>
  <section class="rounded-3xl border border-white/10 bg-panel p-4 sm:p-5" aria-labelledby="notif-title">
    <div v-if="checkingSubscription" class="skeleton h-12" aria-hidden="true"></div>

    <div v-else-if="isDeviceSubscribed" class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-3.5 min-w-0">
        <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-slate-300">
          <Bell class="size-5" aria-hidden="true" />
        </span>
        <div class="min-w-0">
          <h2 id="notif-title" class="text-sm font-semibold text-slate-100">Recordatorio diario</h2>
          <p class="truncate text-xs text-slate-400">8:00 a. m. · activo en este dispositivo</p>
        </div>
      </div>
      <Check class="size-5 shrink-0 text-emerald-400" aria-hidden="true" />
    </div>

    <div v-else class="space-y-3">
      <div class="flex items-center gap-3.5">
        <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-emerald-300">
          <Bell class="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 id="notif-title" class="text-base font-semibold leading-tight">Recordatorio diario</h2>
          <p class="text-xs text-slate-400">Todos los días a las 8:00 a. m. · {{ permissionLabel }}</p>
        </div>
      </div>

      <button
        type="button"
        :disabled="subscribing"
        @click="handleSubscribe"
        class="press flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-emerald-950 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
      >
        <Bell class="size-4" aria-hidden="true" />
        {{ subscribing ? 'Activando…' : 'Activar notificaciones en este dispositivo' }}
      </button>
    </div>
  </section>
</template>