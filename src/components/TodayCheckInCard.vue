<script setup>
import { computed } from 'vue'
import { Check, X, Clock } from 'lucide-vue-next'
import { normalizeShiftType } from '../composables/useWorkLogs'
import { formatCop } from '../composables/usePayRates'

const props = defineProps({
  loading: { type: Boolean, required: true },
  hasAnsweredToday: { type: Boolean, required: true },
  todayLog: { type: Object, default: null },
  isSaving: { type: Boolean, default: false },
  fullDayAmount: { type: Number, default: 60000 },
  halfDayAmount: { type: Number, default: 35000 },
})

const emit = defineEmits(['answer'])

const currentShift = computed(() => normalizeShiftType(props.todayLog))

const answeredConfig = computed(() => {
  if (currentShift.value === 'full') {
    return {
      title: `Día completo (${formatCop(props.fullDayAmount)})`,
      boxClass: 'border-emerald-300/25 bg-emerald-400/[0.07]',
      badgeClass: 'bg-emerald-400 text-emerald-950',
      textClass: 'text-emerald-200',
      icon: Check,
    }
  }
  if (currentShift.value === 'half') {
    return {
      title: `Medio día (${formatCop(props.halfDayAmount)})`,
      boxClass: 'border-emerald-300/25 bg-emerald-400/[0.07]',
      badgeClass: 'bg-emerald-400 text-emerald-950',
      textClass: 'text-emerald-200',
      icon: Clock,
    }
  }
  return {
    title: 'No trabajó',
    boxClass: 'border-rose-300/25 bg-rose-400/[0.07]',
    badgeClass: 'bg-rose-400 text-rose-950',
    textClass: 'text-rose-200',
    icon: X,
  }
})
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
        <h2 id="today-title" class="text-2xl font-bold tracking-tight">¿Cómo trabajaste hoy?</h2>
        <p class="mt-1 text-sm text-slate-400">Un toque y queda registrado.</p>

        <div class="mt-5 grid grid-cols-3 gap-2.5 sm:gap-3">
          <button
            type="button"
            :disabled="isSaving"
            @click="emit('answer', 'full')"
            class="press flex h-28 flex-col items-center justify-center gap-1.5 rounded-2xl bg-emerald-400 px-2 text-center font-bold text-emerald-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50 sm:h-32 cursor-pointer"
          >
            <Check class="size-7" stroke-width="3" aria-hidden="true" />
            <span class="text-sm sm:text-base leading-tight">Día completo</span>
            <span class="text-[11px] font-semibold opacity-80">{{ formatCop(fullDayAmount) }}</span>
          </button>

          <button
            type="button"
            :disabled="isSaving"
            @click="emit('answer', 'half')"
            class="press flex h-28 flex-col items-center justify-center gap-1.5 rounded-2xl border border-emerald-300/30 bg-emerald-400/10 px-2 text-center font-bold text-emerald-200 hover:bg-emerald-400/20 disabled:cursor-not-allowed disabled:opacity-50 sm:h-32 cursor-pointer"
          >
            <Clock class="size-7" stroke-width="2.5" aria-hidden="true" />
            <span class="text-sm sm:text-base leading-tight">Medio día</span>
            <span class="text-[11px] font-semibold text-emerald-300/80">{{ formatCop(halfDayAmount) }}</span>
          </button>

          <button
            type="button"
            :disabled="isSaving"
            @click="emit('answer', 'none')"
            class="press flex h-28 flex-col items-center justify-center gap-1.5 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-2 text-center font-bold text-rose-200 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50 sm:h-32 cursor-pointer"
          >
            <X class="size-7" stroke-width="3" aria-hidden="true" />
            <span class="text-sm sm:text-base leading-tight">No trabajé</span>
            <span class="text-[11px] font-semibold text-rose-300/75">$0</span>
          </button>
        </div>

        <p v-if="isSaving" class="mt-3 text-center text-sm text-slate-400" role="status">Guardando…</p>
      </div>

      <!-- Resultado (si ya existe registro de hoy) -->
      <div
        v-else
        key="answered"
        class="flex items-center gap-4 rounded-3xl border p-5 sm:p-6"
        :class="answeredConfig.boxClass"
      >
        <span
          class="grid size-14 shrink-0 place-items-center rounded-full"
          :class="answeredConfig.badgeClass"
        >
          <component :is="answeredConfig.icon" class="size-7" stroke-width="3" aria-hidden="true" />
        </span>
        <div class="min-w-0">
          <p class="text-sm text-slate-400">Hoy quedó guardado</p>
          <p
            id="today-title"
            class="text-2xl font-bold tracking-tight"
            :class="answeredConfig.textClass"
          >
            {{ answeredConfig.title }}
          </p>
          <p class="mt-0.5 text-sm text-slate-400">Si cambió tu día, edítalo en el calendario.</p>
        </div>
      </div>
    </Transition>
  </section>
</template>