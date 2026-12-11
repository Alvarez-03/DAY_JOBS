<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { Check, X, Clock } from 'lucide-vue-next'
import { formatLongDate, resolveLogShift } from '../utils/dateFormat'
import { formatCop } from '../composables/usePayRates'

const props = defineProps({
  log: { type: Object, default: null },
  isSaving: { type: Boolean, default: false },
  fullDayAmount: { type: Number, default: 60000 },
  halfDayAmount: { type: Number, default: 35000 },
})

const emit = defineEmits(['close', 'confirm'])
const sheetRef = ref(null)

const prettyDate = computed(() => (props.log ? formatLongDate(props.log.work_date) : ''))

const currentShift = computed(() => {
  if (!props.log) return null
  return resolveLogShift(props.log)
})

const currentStatusLabel = computed(() => {
  if (currentShift.value === 'full') return `Día completo (${formatCop(props.fullDayAmount)})`
  if (currentShift.value === 'half') return `Medio día (${formatCop(props.halfDayAmount)})`
  if (currentShift.value === 'none') return 'No trabajó'
  return 'Sin registrar'
})

watch(
  () => props.log,
  (val) => {
    if (val) nextTick(() => sheetRef.value?.focus())
  }
)

function handleClose() {
  if (props.isSaving) return
  emit('close')
}
</script>

<template>
  <Transition name="fade">
    <div
      v-if="log"
      class="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      @click.self="handleClose"
    >
      <Transition name="sheet" appear>
        <div
          v-if="log"
          ref="sheetRef"
          tabindex="-1"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-title"
          class="w-full max-w-md rounded-t-3xl border border-white/10 bg-panel-2 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl outline-none sm:rounded-3xl"
        >
          <div class="mx-auto mb-4 h-1 w-10 rounded-full bg-white/15 sm:hidden" aria-hidden="true"></div>

          <h3 id="edit-title" class="text-xl font-bold tracking-tight">
            {{ currentShift === null ? 'Registrar día' : 'Cambiar registro del día' }}
          </h3>
          <p class="mt-1 text-sm text-slate-400 first-letter:capitalize">{{ prettyDate }}</p>

          <p class="mt-3 text-sm text-slate-300">
            {{
              currentShift === null
                ? '¿Cómo trabajaste este día?'
                : '¿Deseas cambiar cómo quedó registrado este día?'
            }}
          </p>

          <div class="mt-3 flex items-center justify-between rounded-2xl bg-white/[0.04] px-4 py-3">
            <span class="text-sm text-slate-400">Estado actual</span>
            <span
              class="rounded-full px-2.5 py-1 text-xs font-semibold ring-1"
              :class="
                currentShift === 'full' || currentShift === 'half'
                  ? 'bg-emerald-400/10 text-emerald-300 ring-emerald-300/25'
                  : currentShift === 'none'
                    ? 'bg-rose-400/10 text-rose-300 ring-rose-300/25'
                    : 'bg-white/[0.06] text-slate-300 ring-white/15'
              "
            >
              {{ currentStatusLabel }}
            </span>
          </div>

          <div class="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              :disabled="isSaving || currentShift === 'full'"
              @click="emit('confirm', 'full', log.work_date)"
              class="press flex min-h-12 items-center justify-between rounded-2xl bg-emerald-400 px-4 font-bold text-emerald-950 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <span class="flex items-center gap-2">
                <Check class="size-5" stroke-width="3" aria-hidden="true" />
                Día completo
              </span>
              <span class="text-xs font-extrabold">{{ formatCop(fullDayAmount) }}</span>
            </button>

            <button
              type="button"
              :disabled="isSaving || currentShift === 'half'"
              @click="emit('confirm', 'half', log.work_date)"
              class="press flex min-h-12 items-center justify-between rounded-2xl border border-emerald-300/30 bg-emerald-400/10 px-4 font-bold text-emerald-200 hover:bg-emerald-400/20 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <span class="flex items-center gap-2">
                <Clock class="size-5" stroke-width="2.5" aria-hidden="true" />
                Medio día
              </span>
              <span class="text-xs font-bold text-emerald-300">{{ formatCop(halfDayAmount) }}</span>
            </button>

            <button
              type="button"
              :disabled="isSaving || currentShift === 'none'"
              @click="emit('confirm', 'none', log.work_date)"
              class="press flex min-h-12 items-center justify-between rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 font-bold text-rose-200 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <span class="flex items-center gap-2">
                <X class="size-5" stroke-width="3" aria-hidden="true" />
                No trabajó
              </span>
              <span class="text-xs font-semibold text-rose-300/80">$0</span>
            </button>

            <button
              type="button"
              :disabled="isSaving"
              @click="handleClose"
              class="press min-h-12 rounded-2xl border border-white/10 px-4 font-medium text-slate-300 hover:bg-white/[0.06] disabled:opacity-50 cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </div>
      </Transition>
    </div>
  </Transition>
</template>