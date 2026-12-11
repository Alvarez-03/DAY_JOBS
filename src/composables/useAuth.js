import { ref, onMounted } from 'vue'
import { toast } from 'vue3-toastify'
import { supabase } from '../lib/supabase'

const user = ref(null)
const authLoading = ref(true)

export function useAuth() {
  async function initAuth() {
    authLoading.value = true
    const { data } = await supabase.auth.getSession()
    user.value = data.session?.user ?? null
    authLoading.value = false

    supabase.auth.onAuthStateChange((_event, session) => {
      user.value = session?.user ?? null
    })
  }

  async function signInWithGoogle() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    })
    if (error) {
      toast.error('Error al iniciar sesión con Google: ' + error.message)
    }
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) {
      toast.error('Error al cerrar sesión')
    } else {
      user.value = null
      toast.info('Sesión cerrada')
    }
  }

  onMounted(() => {
    if (authLoading.value) initAuth()
  })

  return {
    user,
    authLoading,
    signInWithGoogle,
    signOut,
  }
}