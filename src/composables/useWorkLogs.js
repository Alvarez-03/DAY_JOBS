import { ref, computed } from 'vue'
import { toast } from 'vue3-toastify'
import { supabase } from '../lib/supabase'
import { getTodayLocalDate, saveWorkLog } from '../lib/push'
import { formatDateKey, getMonthRange, parseLocalDate } from '../utils/dateFormat'

export function useWorkLogs() {
  const today = ref(getTodayLocalDate())
  const recentLogs = ref([])
  const monthLogs = ref([])
  const loading = ref(true)
  const loadingMonth = ref(false)
  const savingDate = ref(null)

  const initialDate = parseLocalDate(today.value)
  const selectedYear = ref(initialDate.getFullYear())
  const selectedMonth = ref(initialDate.getMonth())

  const todayLog = computed(
    () => recentLogs.value.find((l) => l.work_date === today.value) || null
  )
  const hasAnsweredToday = computed(() => Boolean(todayLog.value))

  // Contadores del mes actual para la pantalla Inicio
  const currentMonthPrefix = computed(() => today.value.slice(0, 7))
  const currentMonthLogs = computed(() =>
    recentLogs.value.filter((l) => l.work_date.startsWith(currentMonthPrefix.value))
  )
  const currentMonthYes = computed(
    () => currentMonthLogs.value.filter((l) => l.worked).length
  )
  const currentMonthTotal = computed(() => currentMonthLogs.value.length)
  const currentMonthPercent = computed(() =>
    currentMonthTotal.value
      ? Math.round((currentMonthYes.value / currentMonthTotal.value) * 100)
      : 0
  )

  // Tira visual de últimos 14 días
  const recentStrip = computed(() => {
    const [y, m, d] = today.value.split('-').map(Number)
    const out = []
    for (let i = 13; i >= 0; i--) {
      const dt = new Date(y, m - 1, d - i)
      const key = formatDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate())
      const log = recentLogs.value.find((l) => l.work_date === key)
      out.push({ key, state: log ? (log.worked ? 'yes' : 'no') : 'none' })
    }
    return out
  })

  async function loadRecentLogs() {
    loading.value = true
    const { data, error } = await supabase
      .from('work_logs')
      .select('id, work_date, worked')
      .order('work_date', { ascending: false })
      .limit(45)

    if (error) {
      toast.error('No se pudieron cargar los registros')
    } else {
      recentLogs.value = data || []
    }
    loading.value = false
  }

  async function loadMonthLogs(year = selectedYear.value, month = selectedMonth.value) {
    loadingMonth.value = true
    const { start, end } = getMonthRange(year, month)

    const { data, error } = await supabase
      .from('work_logs')
      .select('id, work_date, worked')
      .gte('work_date', start)
      .lte('work_date', end)
      .order('work_date', { ascending: true })

    if (error) {
      toast.error('No se pudo cargar el calendario del mes')
    } else {
      monthLogs.value = data || []
    }
    loadingMonth.value = false
  }

  function changeMonth(delta) {
    const next = new Date(selectedYear.value, selectedMonth.value + delta, 1)
    selectedYear.value = next.getFullYear()
    selectedMonth.value = next.getMonth()
    loadMonthLogs(selectedYear.value, selectedMonth.value)
  }

  async function handleAnswer(worked, workDate = today.value) {
    if (savingDate.value) return false
    savingDate.value = workDate

    try {
      await saveWorkLog(worked, workDate)
      toast.success(
        worked
          ? `Guardado: Sí trabajó (${workDate})`
          : `Guardado: No trabajó (${workDate})`
      )
      await Promise.all([
        loadRecentLogs(),
        loadMonthLogs(selectedYear.value, selectedMonth.value),
      ])
      return true
    } catch (e) {
      toast.error(e?.message || 'No se pudo guardar el registro')
      return false
    } finally {
      savingDate.value = null
    }
  }

  return {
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
  }
}