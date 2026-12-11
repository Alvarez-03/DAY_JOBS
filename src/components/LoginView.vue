<script setup>
import { ref, getCurrentInstance } from 'vue'
import { Briefcase, ArrowRight } from 'lucide-vue-next'
import { toast } from 'vue3-toastify'
import { supabase } from '../lib/supabase'

const props = defineProps({
  loading: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['login-google'])
const instance = getCurrentInstance()
const internalLoading = ref(false)

async function handleGoogleClick() {
  if (props.loading || internalLoading.value) return

  const hasParentListener = Boolean(
    instance?.vnode?.props?.onLoginGoogle || instance?.vnode?.props?.['onLogin-google']
  )

  if (hasParentListener) {
    emit('login-google')
    return
  }

  internalLoading.value = true
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    })

    if (error) {
      console.error('Error iniciando sesión con Google:', error)
      toast.error(error.message || 'No se pudo iniciar sesión con Google.')
      internalLoading.value = false
    }
  } catch (err) {
    console.error('Error inesperado en OAuth:', err)
    toast.error('Ocurrió un error al conectar con Google.')
    internalLoading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen flex flex-col bg-[#08162e] text-white">
    <!-- Encabezado superior oscuro -->
    <header class="px-5 pt-9 pb-9 flex flex-col items-center text-center">
      <!-- Emblema circular -->
      <div
        class="w-24 h-24 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-amber-600 p-1 shadow-xl mb-4"
      >
        <div
          class="w-full h-full rounded-full bg-[#0c2144] border border-amber-200/30 flex items-center justify-center"
        >
          <Briefcase class="w-10 h-10 text-amber-300" />
        </div>
      </div>

      <h1 class="text-2xl font-extrabold tracking-wide text-white uppercase">
        DAY JOBS
      </h1>
      <p class="text-xs sm:text-sm text-slate-300 max-w-xs mt-1 leading-relaxed">
        Control diario de jornadas, asistencia y recordatorios multidispositivo
      </p>
    </header>

    <!-- Panel blanco inferior -->
    <main
      class="flex-1 bg-white text-slate-900 rounded-t-[28px] px-5 sm:px-7 pt-8 pb-6 shadow-2xl flex flex-col justify-between"
    >
      <div class="max-w-md w-full mx-auto">
        <div class="mb-6">
          <h2 class="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
            Ingresa para registrar tus jornadas
          </h2>
          <p class="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
            Inicia sesión con tu cuenta de Google para sincronizar tu historial y gestionar tus dispositivos.
          </p>
        </div>

        <!-- Botón principal de Google -->
        <button
          type="button"
          :disabled="loading || internalLoading"
          @click="handleGoogleClick"
          class="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 hover:from-sky-600 hover:to-cyan-500 disabled:opacity-60 text-slate-950 font-bold text-sm shadow-md shadow-sky-500/20 flex items-center justify-center gap-3 transition cursor-pointer"
        >
          <span class="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
            <svg class="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.63z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
          </span>
          <span>
            {{
              loading || internalLoading ? 'Redirigiendo a Google...' : 'Continuar con Google'
            }}
          </span>
          <ArrowRight v-if="!(loading || internalLoading)" class="w-4 h-4 stroke-[2.5]" />
        </button>

        <p class="mt-4 text-center text-xs text-slate-400">
          Acceso rápido y seguro desde celular o PC.
        </p>
      </div>

      <!-- Pie inferior discreto -->
      <footer class="max-w-md w-full mx-auto pt-8 text-center text-[11px] text-slate-400">
        DAY JOBS · Control Personal de Jornadas
      </footer>
    </main>
  </div>
</template>