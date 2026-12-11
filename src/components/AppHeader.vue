<script setup>
import { computed } from 'vue'
import { Briefcase } from 'lucide-vue-next'
import { formatFullToday } from '../utils/dateFormat'

const props = defineProps({
  today: { type: String, required: true },
  yesDays: { type: Number, required: true },
  totalDays: { type: Number, required: true },
})

const prettyToday = computed(() => formatFullToday(props.today))
</script>

<template>
  <header class="flex items-center justify-between gap-4">
    <div class="flex min-w-0 items-center gap-3.5">
      <span
        class="grid size-12 shrink-0 place-items-center rounded-2xl bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-300/25 shadow-lg shadow-emerald-950/30"
      >
        <Briefcase class="size-6" aria-hidden="true" />
      </span>
      <div class="min-w-0">
        <h1 class="text-2xl font-extrabold leading-none tracking-tight sm:text-3xl">DAY JOBS</h1>
        <p class="mt-1.5 truncate text-sm text-slate-400 first-letter:capitalize">{{ prettyToday }}</p>
      </div>
    </div>

    <div class="shrink-0 text-right" aria-label="Días trabajados">
      <p class="text-3xl font-bold leading-none tabular-nums text-emerald-300">
        {{ yesDays }}<span class="ml-1 text-base font-medium text-slate-500">/ {{ totalDays }}</span>
      </p>
      <p class="mt-1.5 text-xs text-slate-500">Días sí</p>
    </div>
  </header>
</template>