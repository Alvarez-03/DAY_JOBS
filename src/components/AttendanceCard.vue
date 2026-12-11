<script setup>
import { computed } from 'vue'
import { formatMonthNameLower } from '../utils/dateFormat'

const props = defineProps({
  today: { type: String, required: true },
  attendancePercent: { type: Number, required: true },
  recentStrip: { type: Array, required: true },
})

const monthName = computed(() => formatMonthNameLower(props.today))
</script>

<template>
  <section class="rounded-3xl border border-white/10 bg-panel p-5" aria-labelledby="att-title">
    <div class="flex items-center justify-between gap-3">
      <h2 id="att-title" class="text-sm font-semibold text-slate-200">
        Asistencia de {{ monthName }}
      </h2>
      <p class="text-lg font-extrabold tabular-nums text-white">{{ attendancePercent }}%</p>
    </div>

    <div
      class="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.08]"
      role="progressbar"
      :aria-valuenow="attendancePercent"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-label="Porcentaje de asistencia del mes"
    >
      <div
        class="bar-fill h-full rounded-full bg-emerald-400"
        :style="{ width: attendancePercent + '%' }"
      ></div>
    </div>

    <div class="mt-4 flex items-center justify-between gap-1.5" role="img" aria-label="Últimos 14 días">
      <span
        v-for="d in recentStrip"
        :key="d.key"
        :title="d.key"
        class="h-6 flex-1 rounded-md transition-colors"
        :class="{
          'bg-emerald-400': d.state === 'yes',
          'bg-rose-400': d.state === 'no',
          'bg-white/[0.07]': d.state === 'none',
        }"
      ></span>
    </div>
    <p class="mt-2.5 text-xs text-slate-500">Últimos 14 días</p>
  </section>
</template>