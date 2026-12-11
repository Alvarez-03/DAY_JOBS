<script setup>
import { ref, watch, onMounted } from 'vue'
import { toast } from 'vue3-toastify'
import {
  Smartphone,
  Monitor,
  Bell,
  Trash2,
  LogOut,
  Plus,
  CheckCircle2,
  Coins,
  Save,
  RotateCcw,
} from 'lucide-vue-next'
import {
  subscribeDeviceToPush,
  checkDeviceSubscription,
  getUserDevices,
  removeUserDevice,
  getDeviceInfo,
} from '../lib/push'
import { formatCop } from '../composables/usePayRates'

const props = defineProps({
  user: { type: Object, required: true },
  fullDayAmount: { type: Number, default: 60000 },
  halfDayAmount: { type: Number, default: 35000 },
  savingRates: { type: Boolean, default: false },
})

const emit = defineEmits(['logout', 'save-rates'])

const devices = ref([])
const loadingDevices = ref(true)
const currentEndpoint = ref(null)
const isCurrentSubscribed = ref(false)
const registering = ref(false)
const customDeviceName = ref(getDeviceInfo().name)

const fullInput = ref(props.fullDayAmount)
const halfInput = ref(props.halfDayAmount)

watch(
  () => [props.fullDayAmount, props.halfDayAmount],
  ([nextFull, nextHalf]) => {
    fullInput.value = nextFull
    halfInput.value = nextHalf
  }
)

function handleSaveRates() {
  emit('save-rates', Number(fullInput.value), Number(halfInput.value))
}

function resetDefaultRates() {
  fullInput.value = 60000
  halfInput.value = 35000
}

async function loadDevices() {
  loadingDevices.value = true
  try {
    const status = await checkDeviceSubscription()
    isCurrentSubscribed.value = status.subscribed
    currentEndpoint.value = status.endpoint
    devices.value = await getUserDevices()
  } catch {
    toast.error('No se pudieron cargar los dispositivos')
  } finally {
    loadingDevices.value = false
  }
}

async function handleRegisterCurrentDevice() {
  if (registering.value) return
  registering.value = true
  try {
    await subscribeDeviceToPush(customDeviceName.value.trim() || null)
    toast.success('Dispositivo registrado para notificaciones')
    await loadDevices()
  } catch (e) {
    toast.error(e.message || 'No se pudo registrar el dispositivo')
  } finally {
    registering.value = false
  }
}

async function handleDeleteDevice(device) {
  const isCurrent = device.endpoint === currentEndpoint.value
  try {
    await removeUserDevice(device.id, isCurrent)
    toast.info(`Dispositivo "${device.device_name}" eliminado`)
    await loadDevices()
  } catch {
    toast.error('No se pudo eliminar el dispositivo')
  }
}

onMounted(loadDevices)
</script>

<template>
  <div class="space-y-5">
    <header>
      <h1 class="text-2xl font-extrabold tracking-tight sm:text-3xl">Ajustes</h1>
      <p class="mt-1 text-sm text-slate-400">Cuenta, tarifas por jornada y dispositivos vinculados.</p>
    </header>

    <!-- Perfil del usuario -->
    <section class="flex items-center justify-between gap-3 rounded-3xl border border-white/10 bg-panel p-4 sm:p-5">
      <div class="flex items-center gap-3.5 min-w-0">
        <img
          v-if="user.user_metadata?.avatar_url"
          :src="user.user_metadata.avatar_url"
          alt="Avatar"
          class="size-11 rounded-full ring-2 ring-emerald-400/30"
        />
        <div class="min-w-0">
          <p class="truncate text-sm font-bold text-white">
            {{ user.user_metadata?.full_name || 'Usuario' }}
          </p>
          <p class="truncate text-xs text-slate-400">{{ user.email }}</p>
        </div>
      </div>

      <button
        type="button"
        @click="emit('logout')"
        class="press flex items-center gap-1.5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 cursor-pointer shrink-0"
      >
        <LogOut class="size-3.5" />
        Salir
      </button>
    </section>

    <!-- Tarifas por jornada (COP) -->
    <section class="rounded-3xl border border-white/10 bg-panel p-5 space-y-4">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5">
          <Coins class="size-5 text-amber-300" />
          <h2 class="text-base font-semibold">Tarifas por jornada (COP)</h2>
        </div>

        <button
          type="button"
          @click="resetDefaultRates"
          class="press flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/[0.08] cursor-pointer"
          title="Restablecer valores base ($60.000 y $35.000)"
        >
          <RotateCcw class="size-3.5" />
          Base
        </button>
      </div>

      <p class="text-xs text-slate-400">
        Configura cuánto ganas por día completo y por medio día. Se aplica al cálculo de tus quincenas (1–15 y 16–fin de mes).
      </p>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label for="settings-full-day" class="block text-xs font-semibold text-slate-300 mb-1.5">
            Día completo ($ COP)
          </label>
          <input
            id="settings-full-day"
            v-model.number="fullInput"
            type="number"
            min="0"
            step="500"
            class="w-full rounded-xl border border-white/10 bg-panel-2 px-3.5 py-2.5 text-sm font-semibold text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
          />
          <p class="mt-1 text-[11px] text-slate-400">
            Vista previa: {{ formatCop(fullInput || 0) }}
          </p>
        </div>

        <div>
          <label for="settings-half-day" class="block text-xs font-semibold text-slate-300 mb-1.5">
            Medio día ($ COP)
          </label>
          <input
            id="settings-half-day"
            v-model.number="halfInput"
            type="number"
            min="0"
            step="500"
            class="w-full rounded-xl border border-white/10 bg-panel-2 px-3.5 py-2.5 text-sm font-semibold text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
          />
          <p class="mt-1 text-[11px] text-slate-400">
            Vista previa: {{ formatCop(halfInput || 0) }}
          </p>
        </div>
      </div>

      <button
        type="button"
        :disabled="savingRates"
        @click="handleSaveRates"
        class="press flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-emerald-950 hover:bg-emerald-300 disabled:opacity-50 cursor-pointer"
      >
        <Save class="size-4" stroke-width="2.5" />
        {{ savingRates ? 'Guardando tarifas...' : 'Guardar tarifas' }}
      </button>
    </section>

    <!-- Registrar este dispositivo -->
    <section class="rounded-3xl border border-white/10 bg-panel p-5 space-y-3.5">
      <div class="flex items-center gap-2.5">
        <Bell class="size-5 text-emerald-300" />
        <h2 class="text-base font-semibold">Notificaciones en este dispositivo</h2>
      </div>

      <div
        v-if="isCurrentSubscribed"
        class="flex items-center gap-2.5 rounded-2xl bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200 ring-1 ring-emerald-300/20"
      >
        <CheckCircle2 class="size-4 shrink-0 text-emerald-400" />
        Este dispositivo ya está registrado y recibirá las alertas de las 8:00 a. m.
      </div>

      <div v-else class="space-y-3">
        <p class="text-xs text-slate-400">
          Asigna un nombre para identificar este teléfono o computador y activa las alertas.
        </p>
        <input
          v-model="customDeviceName"
          type="text"
          placeholder="Ej. Mi Celular Personal"
          class="w-full rounded-xl border border-white/10 bg-panel-2 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
        />
        <button
          type="button"
          :disabled="registering"
          @click="handleRegisterCurrentDevice"
          class="press flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-emerald-950 hover:bg-emerald-300 disabled:opacity-50 cursor-pointer"
        >
          <Plus class="size-4" stroke-width="2.5" />
          {{ registering ? 'Registrando...' : 'Registrar este dispositivo' }}
        </button>
      </div>
    </section>

    <!-- Lista de dispositivos conectados -->
    <section class="rounded-3xl border border-white/10 bg-panel p-5 space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-base font-semibold">Dispositivos conectados</h2>
        <span class="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-xs font-semibold text-slate-300">
          {{ devices.length }}
        </span>
      </div>

      <div v-if="loadingDevices" class="space-y-2">
        <div class="skeleton h-14"></div>
        <div class="skeleton h-14"></div>
      </div>

      <p v-else-if="!devices.length" class="py-4 text-center text-sm text-slate-400">
        No tienes dispositivos registrados para notificaciones aún.
      </p>

      <ul v-else class="divide-y divide-white/[0.06]">
        <li
          v-for="dev in devices"
          :key="dev.id"
          class="flex items-center justify-between gap-3 py-3"
        >
          <div class="flex items-center gap-3 min-w-0">
            <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-emerald-300">
              <Smartphone v-if="dev.device_type === 'mobile'" class="size-5" />
              <Monitor v-else class="size-5" />
            </span>
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <p class="truncate text-sm font-semibold text-slate-100">{{ dev.device_name }}</p>
                <span
                  v-if="dev.endpoint === currentEndpoint"
                  class="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300"
                >
                  Este equipo
                </span>
              </div>
              <p class="text-xs text-slate-500">
                Registrado: {{ new Date(dev.last_active_at).toLocaleDateString('es-CO') }}
              </p>
            </div>
          </div>

          <button
            type="button"
            @click="handleDeleteDevice(dev)"
            aria-label="Eliminar dispositivo"
            class="press grid size-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 hover:border-rose-400/30 hover:bg-rose-500/10 hover:text-rose-300 cursor-pointer"
          >
            <Trash2 class="size-4" />
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>