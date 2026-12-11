<script setup>
import { computed } from 'vue'
import { ChevronLeft, ChevronRight, Check, X, Clock } from 'lucide-vue-next'
import { buildMonthCells, formatMonthTitle, resolveLogShift } from '../utils/dateFormat'

const props = defineProps({
  year: { type: Number, required: true },
  month: { type: Number, required: true },
  logs: { type: Array, required: true },
  loading: { type: Boolean, default: false },
  today: { type: String, required: true },
  savingDate: { type: String, default: null },
})

const emit = defineEmits(['prev-month', 'next-month', 'select-day'])

const weekDays = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

const monthTitle = computed(() => formatMonthTitle(props.year, props.month))

const logsMap = computed(() => {
  const map = new Map()
  for (const item of props.logs) {
    if (!item?.work_date) continue
    const key = String(item.work_date).slice(0, 10)
    map.set(key, item)
  }
  return map
})

const cells = computed(() =>
  buildMonthCells(props.year, props.month, logsMap.value, props.today)
)

const fullDaysCount = computed(
  () => props.logs.filter((l) => resolveLogShift(l) === 'full').length
)
const halfDaysCount = computed(
  () => props.logs.filter((l) => resolveLogShift(l) === 'half').length
)
const noDaysCount = computed(
  () => props.logs.filter((l) => resolveLogShift(l) === 'none').length
)
const totalWorkedDays = computed(() => fullDaysCount.value + halfDaysCount.value)
const totalAnswered = computed(
  () => fullDaysCount.value + halfDaysCount.value + noDaysCount.value
)
const attendancePercent = computed(() =>
  totalAnswered.value ? Math.round((totalWorkedDays.value / totalAnswered.value) * 100) : 0
)

function getStatusAriaLabel(status) {
  if (status === 'full') return 'Día completo'
  if (status === 'half') return 'Medio día'
  if (status === 'none') return 'No trabajó'
  if (status === 'today-pending') return 'Hoy sin responder'
  if (status === 'future') return 'Día futuro'
  return 'Sin registro'
}

function handleCellClick(cell) {
  if (cell.isFuture || props.savingDate) return
  const shiftType = resolveLogShift(cell.log)
  emit('select-day', {
    id: cell.log?.id ?? null,
    work_date: cell.dateKey,
    shift_type: shiftType,
    worked: shiftType === 'full' || shiftType === 'half' ? true : shiftType === 'none' ? false : null,
  })
}
</script>

<template>
  <div class="space-y-5">
    <!-- Título de la pantalla -->
    <header>
      <h1 class="text-2xl font-extrabold tracking-tight sm:text-3xl">Calendario</h1>
      <p class="mt-1 text-sm text-slate-400">Tu mes de un vistazo. Toca un día para cambiarlo.</p>
    </header>

    <!-- Selector de mes -->
    <div class="flex items-center justify-between gap-3">
      <button
        type="button"
        @click="emit('prev-month')"
        aria-label="Mes anterior"
        class="press grid size-10 place-items-center rounded-xl border border-white/10 bg-panel text-slate-300 hover:bg-white/[0.07] hover:text-white cursor-pointer"
      >
        <ChevronLeft class="size-5" aria-hidden="true" />
      </button>

      <h2 class="text-base font-bold capitalize tracking-tight text-slate-100 sm:text-lg">
        {{ monthTitle }}
      </h2>

      <button
        type="button"
        @click="emit('next-month')"
        aria-label="Mes siguiente"
        class="press grid size-10 place-items-center rounded-xl border border-white/10 bg-panel text-slate-300 hover:bg-white/[0.07] hover:text-white cursor-pointer"
      >
        <ChevronRight class="size-5" aria-hidden="true" />
      </button>
    </div>

    <!-- Encabezado días de la semana (Lunes a Domingo) -->
    <div>
      <div class="mb-2 grid grid-cols-7 gap-1.5 text-center">
        <span
          v-for="(dayLabel, idx) in weekDays"
          :key="idx"
          class="text-xs font-semibold text-slate-500"
        >
          {{ dayLabel }}
        </span>
      </div>

      <!-- Cuadrícula del mes -->
      <div v-if="loading" class="grid grid-cols-7 gap-1.5" aria-hidden="true">
        <div v-for="n in 35" :key="n" class="skeleton h-14 rounded-xl"></div>
      </div>

      <div v-else class="grid grid-cols-7 gap-1.5">
        <template v-for="cell in cells" :key="cell.key">
          <!-- Espacios vacíos antes del día 1 -->
          <div v-if="cell.type === 'empty'" class="h-14" aria-hidden="true"></div>

          <!-- Celda de día -->
          <button
            v-else
            type="button"
            :disabled="cell.isFuture || Boolean(savingDate)"
            @click="handleCellClick(cell)"
            :aria-label="`${cell.dateKey}: ${getStatusAriaLabel(cell.status)}`"
            class="press flex h-14 flex-col items-center justify-center gap-1 rounded-xl border text-xs transition-colors"
            :class="{
              'border-emerald-400/25 bg-emerald-400/[0.08] text-slate-100 hover:border-emerald-400/50 hover:bg-emerald-400/[0.14] cursor-pointer':
                cell.status === 'full',
              'border-emerald-300/25 bg-emerald-400/[0.04] text-slate-100 hover:border-emerald-300/45 hover:bg-emerald-400/[0.10] cursor-pointer':
                cell.status === 'half',
              'border-rose-400/25 bg-rose-400/[0.08] text-slate-100 hover:border-rose-400/50 hover:bg-rose-400/[0.14] cursor-pointer':
                cell.status === 'none',
              'border-emerald-400/60 bg-emerald-400/[0.06] text-white ring-1 ring-emerald-400/20 hover:bg-emerald-400/[0.12] cursor-pointer':
                cell.status === 'today-pending',
              'border-white/[0.06] bg-panel text-slate-200 hover:border-white/20 hover:bg-white/[0.05] cursor-pointer':
                cell.status === 'unlogged',
              'border-white/[0.04] bg-panel/60 text-slate-500 opacity-50 cursor-default':
                cell.status === 'future',
            }"
          >
            <span class="font-bold tabular-nums leading-none">{{ cell.day }}</span>

            <!-- Marca por tipo de jornada -->
            <span
              v-if="cell.status === 'full'"
              class="grid size-4 place-items-center rounded-full bg-emerald-400 text-emerald-950"
            >
              <Check class="size-2.5" stroke-width="3.5" aria-hidden="true" />
            </span>

            <span
              v-else-if="cell.status === 'half'"
              class="inline-flex h-4 items-center justify-center rounded-full border border-emerald-300/40 bg-emerald-400/15 px-1.5 text-[9px] font-extrabold leading-none text-emerald-200"
            >
              1/2
            </span>

            <span
              v-else-if="cell.status === 'none'"
              class="grid size-4 place-items-center rounded-full bg-rose-400 text-rose-950"
            >
              <X class="size-2.5" stroke-width="3.5" aria-hidden="true" />
            </span>

            <span
              v-else-if="cell.status === 'today-pending'"
              class="size-4 rounded-full border-2 border-dashed border-emerald-400"
              aria-hidden="true"
            ></span>

            <!-- Espacio reservado para mantener alineación en días sin marca -->
            <span v-else class="h-4" aria-hidden="true"></span>
          </button>
        </template>
      </div>
    </div>

    <!-- Leyenda -->
    <div class="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-300">
      <div class="flex items-center gap-1.5">
        <span class="grid size-4 place-items-center rounded-full bg-emerald-400 text-emerald-950">
          <Check class="size-2.5" stroke-width="3.5" aria-hidden="true" />
        </span>
        <span>Día completo</span>
      </div>

      <div class="flex items-center gap-1.5">
        <span
          class="inline-flex h-4 items-center justify-center rounded-full border border-emerald-300/40 bg-emerald-400/15 px-1.5 text-[9px] font-extrabold leading-none text-emerald-200"
        >
          1/2
        </span>
        <span>Medio día</span>
      </div>

      <div class="flex items-center gap-1.5">
        <span class="grid size-4 place-items-center rounded-full bg-rose-400 text-rose-950">
          <X class="size-2.5" stroke-width="3.5" aria-hidden="true" />
        </span>
        <span>No trabajó</span>
      </div>

      <div class="flex items-center gap-1.5">
        <span
          class="size-4 rounded-full border-2 border-dashed border-emerald-400"
          aria-hidden="true"
        ></span>
        <span>Sin responder</span>
      </div>
    </div>

    <!-- Resumen del mes -->
    <section
      class="grid grid-cols-3 divide-x divide-white/[0.06] rounded-3xl border border-white/10 bg-panel py-4 text-center"
      aria-label="Resumen del mes"
    >
      <div class="px-2">
        <p class="text-2xl font-extrabold tabular-nums text-emerald-400">{{ totalWorkedDays }}</p>
        <p class="mt-1 text-xs text-slate-400">
          Trabajados ({{ fullDaysCount }}D · {{ halfDaysCount }}½)
        </p>
      </div>

      <div class="px-2">
        <p class="text-2xl font-extrabold tabular-nums text-rose-400">{{ noDaysCount }}</p>
        <p class="mt-1 text-xs text-slate-400">No trabajó</p>
      </div>

      <div class="px-2">
        <p class="text-2xl font-extrabold tabular-nums text-white">{{ attendancePercent }}%</p>
        <p class="mt-1 text-xs text-slate-400">Asistencia</p>
      </div>
    </section>
  </div>
</template>