<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { toast } from 'vue3-toastify'
import { supabase } from './lib/supabase'
import { useAuth } from './composables/useAuth'
import { useWorkLogs } from './composables/useWorkLogs'
import { usePayRates } from './composables/usePayRates'
import LoginView from './components/LoginView.vue'
import AppHeader from './components/AppHeader.vue'
import TodayCheckInCard from './components/TodayCheckInCard.vue'
import AttendanceCard from './components/AttendanceCard.vue'
import PushReminderCard from './components/PushReminderCard.vue'
import FortnightSummaryCard from './components/FortnightSummaryCard.vue'
import CalendarView from './components/CalendarView.vue'
import SettingsView from './components/SettingsView.vue'
import EditLogModal from './components/EditLogModal.vue'
import BottomNav from './components/BottomNav.vue'

const { user, authLoading, signInWithGoogle, signOut } = useAuth()

const {
  today,
  recentLogs,
  monthLogs,
  loading,
  loadingMonth,
  savingDate,
  selectedYear,
  selectedMonth,
  todayLog,
  hasAnsweredToday,
  currentMonthYes,
  currentMonthTotal,
  currentMonthPercent,
  recentStrip,
  loadRecentLogs,
  loadMonthLogs,
  changeMonth,
  handleAnswer,
} = useWorkLogs()

const {
  fullDayAmount,
  halfDayAmount,
  savingRates,
  fetchRates,
  saveRates,
  getFortnightSummary,
  buildWhatsAppSummary,
  copyWhatsAppSummary,
} = usePayRates(supabase, user)

const activeTab = ref('inicio')
const editingLog = ref(null)

function handleSelectTab(item) {
  if (!item.enabled) {
    toast.info(`La sección ${item.label} estará disponible pronto.`)
    return
  }
  activeTab.value = item.id
}

function openEditDay(dayPayload) {
  editingLog.value = { ...dayPayload }
}

function closeEditDay() {
  if (savingDate.value) return
  editingLog.value = null
}

async function confirmEditDay(nextShiftOrWorked, workDate) {
  const ok = await handleAnswer(nextShiftOrWorked, workDate)
  if (ok) editingLog.value = null
}

function onKeydown(e) {
  if (e.key === 'Escape' && editingLog.value) closeEditDay()
}

async function handleQueryAnswer() {
  const params = new URLSearchParams(window.location.search)
  const date = params.get('date')
  const answer = params.get('answer')
  if (date && (answer === 'yes' || answer === 'no')) {
    await handleAnswer(answer === 'yes', date)
    window.history.replaceState({}, '', window.location.pathname)
  }
}

watch(
  user,
  async (currentUser) => {
    if (currentUser) {
      await Promise.all([fetchRates(), loadRecentLogs(), loadMonthLogs()])
      await handleQueryAnswer()
    }
  },
  { immediate: true }
)

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="min-h-dvh text-slate-100 antialiased">
    <!-- Cargando sesión -->
    <div v-if="authLoading" class="flex min-h-dvh items-center justify-center">
      <div class="skeleton h-12 w-40"></div>
    </div>

    <!-- Pantalla de Login con Google -->
    <LoginView
      v-else-if="!user"
      @login="signInWithGoogle"
    />

    <!-- App Autenticada -->
    <template v-else>
      <main
        class="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] sm:gap-5 sm:px-6 sm:pt-10"
      >
        <template v-if="activeTab === 'inicio'">
          <AppHeader
            :today="today"
            :yes-days="currentMonthYes"
            :total-days="currentMonthTotal"
          />

          <TodayCheckInCard
            :loading="loading"
            :has-answered-today="hasAnsweredToday"
            :today-log="todayLog"
            :is-saving="Boolean(savingDate)"
            :full-day-amount="fullDayAmount"
            :half-day-amount="halfDayAmount"
            @answer="handleAnswer"
          />

          <AttendanceCard
            :today="today"
            :attendance-percent="currentMonthPercent"
            :recent-strip="recentStrip"
          />

          <PushReminderCard />
        </template>

        <CalendarView
          v-else-if="activeTab === 'calendario'"
          :year="selectedYear"
          :month="selectedMonth"
          :logs="monthLogs"
          :loading="loadingMonth"
          :today="today"
          :saving-date="savingDate"
          @prev-month="changeMonth(-1)"
          @next-month="changeMonth(1)"
          @select-day="openEditDay"
        />

        <template v-else-if="activeTab === 'historial'">
          <FortnightSummaryCard
            :logs="recentLogs"
            :full-day-amount="fullDayAmount"
            :half-day-amount="halfDayAmount"
            :get-fortnight-summary="getFortnightSummary"
            :build-whats-app-summary="buildWhatsAppSummary"
            :copy-whats-app-summary="copyWhatsAppSummary"
          />
        </template>

        <SettingsView
          v-else-if="activeTab === 'ajustes'"
          :user="user"
          :full-day-amount="fullDayAmount"
          :half-day-amount="halfDayAmount"
          :saving-rates="savingRates"
          @save-rates="saveRates"
          @logout="signOut"
        />
      </main>

      <EditLogModal
        :log="editingLog"
        :is-saving="Boolean(savingDate)"
        @close="closeEditDay"
        @confirm="confirmEditDay"
        :full-day-amount="fullDayAmount"
        :half-day-amount="halfDayAmount"
      />

      <BottomNav
        :active-tab="activeTab"
        @select="handleSelectTab"
      />
    </template>
  </div>
</template>