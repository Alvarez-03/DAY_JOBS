<script setup>
import { CalendarCheck2, Pencil } from 'lucide-vue-next'
import { formatShortDate } from '../utils/dateFormat'

defineProps({
  logs: { type: Array, required: true },
  loading: { type: Boolean, required: true },
  savingDate: { type: String, default: null },
})

const emit = defineEmits(['edit'])
</script>

<template>
  <section class="rounded-3xl border border-white/10 bg-panel p-5" aria-labelledby="hist-title">
    <h2 id="hist-title" class="flex items-center gap-2.5 text-lg font-semibold">
      <CalendarCheck2 class="size-5 text-emerald-300" aria-hidden="true" />
      Historial reciente
    </h2>

    <div v-if="loading" class="mt-4 space-y-2" aria-hidden="true">
      <div class="skeleton h-14"></div>
      <div class="skeleton h-14"></div>
    </div>

    <p
      v-else-if="!logs.length"
      class="mt-4 rounded-2xl bg-white/[0.03] px-4 py-6 text-center text-sm text-slate-400"
    >
      Aún no hay registros. Responde la pregunta de hoy para empezar.
    </p>

    <ul v-else class="mt-3 divide-y divide-white/[0.06]">
      <li
        v-for="log in logs"
        :key="log.id ?? log.work_date"
        class="flex items-center justify-between gap-3 py-3"
      >
        <div class="min-w-0">
          <p class="truncate text-[15px] font-medium first-letter:capitalize">
            {{ formatShortDate(log.work_date) }}
          </p>
          <p class="mt-0.5 text-xs tabular-nums text-slate-500">{{ log.work_date }}</p>
        </div>

        <div class="flex shrink-0 items-center gap-2.5">
          <span
            class="rounded-full px-2.5 py-1 text-xs font-semibold ring-1"
            :class="
              log.worked
                ? 'bg-emerald-400/10 text-emerald-300 ring-emerald-300/25'
                : 'bg-rose-400/10 text-rose-300 ring-rose-300/25'
            "
          >
            {{ log.worked ? 'Sí trabajó' : 'No trabajó' }}
          </span>

          <button
            type="button"
            :disabled="Boolean(savingDate)"
            @click="emit('edit', log)"
            :aria-label="'Editar ' + log.work_date"
            class="press flex min-h-10 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm font-medium text-slate-200 hover:bg-white/[0.09] disabled:opacity-50 cursor-pointer"
          >
            <Pencil class="size-3.5" aria-hidden="true" />
            Editar
          </button>
        </div>
      </li>
    </ul>
  </section>
</template>