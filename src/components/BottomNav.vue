<script setup>
import { Home, Calendar, History, SlidersHorizontal } from 'lucide-vue-next'

defineProps({
  activeTab: { type: String, required: true },
})

const emit = defineEmits(['select'])

const navItems = [
  { id: 'inicio', label: 'Inicio', icon: Home, enabled: true },
  { id: 'calendario', label: 'Calendario', icon: Calendar, enabled: true },
  { id: 'historial', label: 'Historial', icon: History, enabled: false },
  { id: 'ajustes', label: 'Ajustes', icon: SlidersHorizontal, enabled: false },
]
</script>

<template>
  <nav
    aria-label="Navegación principal"
    class="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0b111e]/95 backdrop-blur-lg pb-[env(safe-area-inset-bottom)]"
  >
    <div class="mx-auto grid max-w-xl grid-cols-4">
      <button
        v-for="item in navItems"
        :key="item.id"
        type="button"
        :aria-current="activeTab === item.id ? 'page' : undefined"
        @click="emit('select', item)"
        class="press flex flex-col items-center justify-center gap-1 py-3 text-[11px] font-medium transition-colors cursor-pointer"
        :class="
          activeTab === item.id
            ? 'text-emerald-400'
            : item.enabled
              ? 'text-slate-400 hover:text-slate-200'
              : 'text-slate-500/80'
        "
      >
        <component :is="item.icon" class="size-5" aria-hidden="true" />
        <span>{{ item.label }}</span>
      </button>
    </div>
  </nav>
</template>