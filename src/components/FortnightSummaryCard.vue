<script setup>
import { ref, computed, watch } from 'vue'
import { Copy, Check, CalendarRange, Briefcase } from 'lucide-vue-next'
import {
  formatCop,
  getBogotaTodayParts,
  getDefaultFortnight,
} from '../composables/usePayRates'

const props = defineProps({
  logs: {
    type: Array,
    default: () => [],
  },
  fullDayAmount: {
    type: Number,
    default: 60000,
  },
  halfDayAmount: {
    type: Number,
    default: 35000,
  },
  getFortnightSummary: {
    type: Function,
    required: true,
  },
  buildWhatsAppSummary: {
    type: Function,
    required: true,
  },
  copyWhatsAppSummary: {
    type: Function,
    required: true,
  },
})

const todayParts = getBogotaTodayParts()
const selectedPeriod = ref(getDefaultFortnight(todayParts.day))
const copiedRecently = ref(false)

// Mantener sincronizada la quincena por defecto si cambia el día
watch(
  () => todayParts.day,
  (newDay) => {
    selectedPeriod.value = getDefaultFortnight(newDay)
  }
)

const isPaydayNotice = computed(() => {
  return todayParts.day === 15 || todayParts.day === 30 || todayParts.day === 31
})

const summary = computed(() => {
  return props.getFortnightSummary(props.logs, {
    year: todayParts.year,
    month: todayParts.month,
    period: selectedPeriod.value,
    lastDayOfMonth: todayParts.lastDayOfMonth,
  })
})

const whatsappPreview = computed(() => {
  const items = (summary.value?.workedLogs || []).map((item) => {
    const dayNumber = Number(String(item.work_date).slice(-2))
    const tag = item.shift_type === 'half' ? 'MD' : 'DIA'
    return `${dayNumber} ${tag}`
  })

  return items.length
    ? items.join(', ')
    : 'No hay días trabajados en esta quincena.'
})

async function handleCopy() {
  if (!summary.value?.workedLogs?.length) return
  try {
    await navigator.clipboard.writeText(whatsappPreview.value)
    copiedRecently.value = true
    setTimeout(() => {
      copiedRecently.value = false
    }, 2000)
  } catch {
    // Fallback por si el navegador bloquea clipboard directo
    const textarea = document.createElement('textarea')
    textarea.value = whatsappPreview.value
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
    copiedRecently.value = true
    setTimeout(() => {
      copiedRecently.value = false
    }, 2000)
  }
}
</script>

<template>
  <div class="space-y-5">
    <header>
      <h1 class="text-2xl font-extrabold tracking-tight sm:text-3xl">Liquidación</h1>
      <p class="mt-1 text-sm text-slate-400">Resumen quincenal y copia rápida para WhatsApp.</p>
    </header>

    <section class="rounded-3xl border border-white/10 bg-panel p-4 sm:p-5 space-y-4">
      <!-- Encabezado y selector de quincena -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div class="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-300/20">
            <CalendarRange class="size-5" aria-hidden="true" />
          </div>
          <div class="min-w-0">
            <h2 class="text-base font-bold text-white">Liquidación quincenal</h2>
            <p class="text-xs text-slate-400">
              Rango {{ String(summary.startDay).padStart(2, '0') }} al
              {{ String(summary.endDay).padStart(2, '0') }} · Solo días trabajados
            </p>
          </div>
        </div>

        <div class="inline-flex rounded-xl border border-white/10 bg-panel-2 p-1 text-xs font-semibold">
          <button
            type="button"
            @click="selectedPeriod = 'first'"
            :class="[
              'press px-3 py-1.5 rounded-lg transition cursor-pointer',
              selectedPeriod === 'first'
                ? 'bg-emerald-400 text-emerald-950 font-bold'
                : 'text-slate-400 hover:text-white',
            ]"
          >
            1 al 15
          </button>
          <button
            type="button"
            @click="selectedPeriod = 'second'"
            :class="[
              'press px-3 py-1.5 rounded-lg transition cursor-pointer',
              selectedPeriod === 'second'
                ? 'bg-emerald-400 text-emerald-950 font-bold'
                : 'text-slate-400 hover:text-white',
            ]"
          >
            16 al {{ todayParts.lastDayOfMonth }}
          </button>
        </div>
      </div>

      <!-- Aviso de corte si hoy es 15, 30 o 31 -->
      <div
        v-if="isPaydayNotice"
        class="rounded-2xl border border-amber-300/25 bg-amber-400/10 px-4 py-3 text-xs font-medium text-amber-200"
      >
        Hoy es día {{ todayParts.day }}: el resumen está listo con los días trabajados de la quincena ({{ summary.startDay }}–{{ summary.endDay }}).
      </div>

      <!-- Métricas de la quincena -->
      <div class="grid grid-cols-3 gap-2.5 text-center">
        <div class="rounded-2xl border border-white/10 bg-panel-2 p-3">
          <div class="text-[11px] text-slate-400">Días completos</div>
          <div class="mt-1 text-lg font-extrabold tabular-nums text-white">
            {{ summary.fullDaysCount }}
          </div>
          <div class="mt-0.5 text-[11px] text-slate-400">
            {{ formatCop(fullDayAmount) }} c/u
          </div>
        </div>

        <div class="rounded-2xl border border-white/10 bg-panel-2 p-3">
          <div class="text-[11px] text-slate-400">Medios días</div>
          <div class="mt-1 text-lg font-extrabold tabular-nums text-white">
            {{ summary.halfDaysCount }}
          </div>
          <div class="mt-0.5 text-[11px] text-slate-400">
            {{ formatCop(halfDayAmount) }} c/u
          </div>
        </div>

        <div class="rounded-2xl border border-emerald-300/25 bg-emerald-400/[0.08] p-3">
          <div class="text-[11px] font-semibold text-emerald-300">Total a pagar</div>
          <div class="mt-1 text-base sm:text-lg font-extrabold tabular-nums text-emerald-200">
            {{ formatCop(summary.totalAmount) }}
          </div>
          <div class="mt-0.5 text-[11px] text-emerald-300/80">
            {{ summary.totalDaysWorked }} {{ summary.totalDaysWorked === 1 ? 'día' : 'días' }}
          </div>
        </div>
      </div>

      <!-- Listado exclusivo de días trabajados -->
      <div class="space-y-2">
        <div class="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
          <Briefcase class="size-3.5 text-emerald-300" aria-hidden="true" />
          <span>Días trabajados en este periodo ({{ summary.workedLogs.length }})</span>
        </div>

        <ul
          v-if="summary.workedLogs.length > 0"
          class="divide-y divide-white/[0.06] rounded-2xl border border-white/10 bg-panel-2 px-3.5"
        >
          <li
            v-for="item in summary.workedLogs"
            :key="item.work_date"
            class="py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm"
          >
            <div class="flex items-center gap-2 min-w-0">
              <span class="font-semibold tabular-nums text-slate-100">{{ item.work_date }}</span>
              <span
                :class="[
                  'rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1',
                  item.shift_type === 'full'
                    ? 'bg-emerald-400/10 text-emerald-300 ring-emerald-300/25'
                    : 'bg-amber-400/10 text-amber-200 ring-amber-300/25',
                ]"
              >
                {{ item.label }}
              </span>
            </div>
            <span class="font-bold tabular-nums text-white shrink-0">
              {{ formatCop(item.amount) }}
            </span>
          </li>
        </ul>

        <p
          v-else
          class="rounded-2xl border border-dashed border-white/10 bg-panel-2/60 p-3.5 text-center text-xs text-slate-400"
        >
          No hay días trabajados registrados en este rango de quincena.
        </p>
      </div>

      <!-- Vista previa y botón Copiar para WhatsApp -->
      <div class="space-y-3">
        <pre
          class="overflow-x-auto whitespace-pre-wrap rounded-2xl border border-white/10 bg-panel-2 p-3.5 font-mono text-xs leading-relaxed text-slate-200"
        >{{ whatsappPreview }}</pre>

        <button
          type="button"
          @click="handleCopy"
          class="press flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-emerald-950 hover:bg-emerald-300 cursor-pointer"
        >
          <Check v-if="copiedRecently" class="size-4" stroke-width="2.5" aria-hidden="true" />
          <Copy v-else class="size-4" stroke-width="2.5" aria-hidden="true" />
          <span>{{ copiedRecently ? '¡Copiado para WhatsApp!' : 'Copiar para WhatsApp' }}</span>
        </button>
      </div>
    </section>
  </div>
</template>