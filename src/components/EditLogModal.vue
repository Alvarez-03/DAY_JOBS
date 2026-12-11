<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { Check, X } from 'lucide-vue-next'
import { formatLongDate } from '../utils/dateFormat'

const props = defineProps({
  log: { type: Object, default: null },
  isSaving: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'confirm'])
const sheetRef = ref(null)

const prettyDate = computed(() => (props.log ? formatLongDate(props.log.work_date) : ''))

const currentStatusLabel = computed(() => {
  if (!props.log) return ''
  if (props.log.worked === true) return 'Sí trabajó'
  if (props.log.worked === false) return 'No trabajó'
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
            {{ log.worked === null ? 'Registrar día' : 'Editar registro' }}
          </h3>
          <p class="mt-1 text-sm text-slate-400 first-letter:capitalize">{{ prettyDate }}</p>

          <p class="mt-3 text-sm text-slate-300">
            {{
              log.worked === null
                ? '¿Quieres marcar este día como que trabajaste?'
                : 'Elige el nuevo estado para este día:'
            }}
          </p>

          <div class="mt-3 flex items-center justify-between rounded-2xl bg-white/[0.04] px-4 py-3">
            <span class="text-sm text-slate-400">Estado actual</span>
            <span
              class="rounded-full px-2.5 py-1 text-xs font-semibold ring-1"
              :class="
                log.worked === true
                  ? 'bg-emerald-400/10 text-emerald-300 ring-emerald-300/25'
                  : log.worked === false
                    ? 'bg-rose-400/10 text-rose-300 ring-rose-300/25'
                    : 'bg-white/[0.06] text-slate-300 ring-white/15'
              "
            >
              {{ currentStatusLabel }}
            </span>
          </div>

          <div class="mt-5 flex flex-col gap-2.5">
            <!-- Día sin registro previo: permite marcar Sí trabajó o No trabajó -->
            <template v-if="log.worked === null">
              <button
                type="button"
                :disabled="isSaving"
                @click="emit('confirm', true, log.work_date)"
                class="press flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-4 font-bold text-emerald-950 hover:bg-emerald-300 disabled:opacity-50 cursor-pointer"
              >
                <Check class="size-5" stroke-width="3" aria-hidden="true" />
                Sí, marcar como trabajé
              </button>

              <button
                type="button"
                :disabled="isSaving"
                @click="emit('confirm', false, log.work_date)"
                class="press flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 font-bold text-rose-200 hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
              >
                <X class="size-5" stroke-width="3" aria-hidden="true" />
                Marcar como No trabajó
              </button>
            </template>

            <!-- Día ya registrado: solo muestra el estado contrario al actual -->
            <button
              v-else-if="log.worked === true"
              type="button"
              :disabled="isSaving"
              @click="emit('confirm', false, log.work_date)"
              class="press flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-rose-400 px-4 font-bold text-rose-950 hover:bg-rose-300 disabled:opacity-50 cursor-pointer"
            >
              <X class="size-5" stroke-width="3" aria-hidden="true" />
              Cambiar a No trabajó
            </button>

            <button
              v-else
              type="button"
              :disabled="isSaving"
              @click="emit('confirm', true, log.work_date)"
              class="press flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-4 font-bold text-emerald-950 hover:bg-emerald-300 disabled:opacity-50 cursor-pointer"
            >
              <Check class="size-5" stroke-width="3" aria-hidden="true" />
              Cambiar a Sí trabajó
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