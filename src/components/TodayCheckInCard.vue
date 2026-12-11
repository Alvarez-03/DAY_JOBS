<script setup>
import { Check, X } from 'lucide-vue-next'

defineProps({
  loading: { type: Boolean, required: true },
  hasAnsweredToday: { type: Boolean, required: true },
  todayLog: { type: Object, default: null },
  isSaving: { type: Boolean, default: false },
})

const emit = defineEmits(['answer'])
</script>

<template>
  <section aria-labelledby="today-title">
    <div v-if="loading" class="skeleton h-44" aria-hidden="true"></div>

    <Transition name="swap" mode="out-in" v-else>
      <!-- Pregunta (solo si aún no hay registro de hoy) -->
      <div
        v-if="!hasAnsweredToday"
        key="question"
        class="rounded-3xl border border-white/10 bg-panel-2 p-5 shadow-2xl shadow-black/30 sm:p-6"
      >
        <h2 id="today-title" class="text-2xl font-bold tracking-tight">¿Trabajaste hoy?</h2>
        <p class="mt-1 text-sm text-slate-400">Un toque y queda registrado.</p>

        <div class="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            :disabled="isSaving"
            @click="emit('answer', true)"
            class="press flex h-28 flex-col items-center justify-center gap-2 rounded-2xl bg-emerald-400 text-lg font-bold text-emerald-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50 sm:h-32 cursor-pointer"
          >
            <Check class="size-8" stroke-width="3" aria-hidden="true" />
            Sí
          </button>

          <button
            type="button"
            :disabled="isSaving"
            @click="emit('answer', false)"
            class="press flex h-28 flex-col items-center justify-center gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/10 text-lg font-bold text-rose-200 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50 sm:h-32 cursor-pointer"
          >
            <X class="size-8" stroke-width="3" aria-hidden="true" />
            No
          </button>
        </div>

        <p v-if="isSaving" class="mt-3 text-center text-sm text-slate-400" role="status">Guardando…</p>
      </div>

      <!-- Resultado (si ya existe registro de hoy) -->
      <div
        v-else
        key="answered"
        class="flex items-center gap-4 rounded-3xl border p-5 sm:p-6"
        :class="
          todayLog.worked
            ? 'border-emerald-300/25 bg-emerald-400/[0.07]'
            : 'border-rose-300/25 bg-rose-400/[0.07]'
        "
      >
        <span
          class="grid size-14 shrink-0 place-items-center rounded-full"
          :class="todayLog.worked ? 'bg-emerald-400 text-emerald-950' : 'bg-rose-400 text-rose-950'"
        >
          <Check v-if="todayLog.worked" class="size-7" stroke-width="3" aria-hidden="true" />
          <X v-else class="size-7" stroke-width="3" aria-hidden="true" />
        </span>
        <div class="min-w-0">
          <p class="text-sm text-slate-400">Hoy quedó guardado</p>
          <p
            id="today-title"
            class="text-2xl font-bold tracking-tight"
            :class="todayLog.worked ? 'text-emerald-200' : 'text-rose-200'"
          >
            {{ todayLog.worked ? 'Sí trabajó' : 'No trabajó' }}
          </p>
          <p class="mt-0.5 text-sm text-slate-400">Si cambió tu día, edítalo en el historial.</p>
        </div>
      </div>
    </Transition>
  </section>
</template>