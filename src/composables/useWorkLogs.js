import { ref, computed } from 'vue'
import { toast } from 'vue3-toastify'
import { supabase } from '../lib/supabase'
import { getTodayLocalDate, saveWorkLog } from '../lib/push'
import { formatDateKey, getMonthRange, parseLocalDate } from '../utils/dateFormat'

const VALID_SHIFTS = ['full', 'half', 'none']

export function normalizeShiftType(logOrValue) {
  if (typeof logOrValue === 'string' && VALID_SHIFTS.includes(logOrValue)) {
    return logOrValue
  }
  if (typeof logOrValue === 'boolean') {
    return logOrValue ? 'full' : 'none'
  }
  if (logOrValue && typeof logOrValue === 'object') {
    if (VALID_SHIFTS.includes(logOrValue.shift_type)) {
      return logOrValue.shift_type
    }
    if (typeof logOrValue.worked === 'boolean') {
      return logOrValue.worked ? 'full' : 'none'
    }
  }
  return 'none'
}

export function isWorkedShift(shiftType) {
  return shiftType === 'full' || shiftType === 'half'
}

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
    () =>
      currentMonthLogs.value.filter((l) => isWorkedShift(normalizeShiftType(l))).length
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
      if (!log) {
        out.push({ key, state: 'none', shiftType: null })
      } else {
        const shift = normalizeShiftType(log)
        out.push({
          key,
          state: isWorkedShift(shift) ? 'yes' : 'no',
          shiftType: shift,
        })
      }
    }
    return out
  })

  async function loadRecentLogs() {
    loading.value = true
    const { data, error } = await supabase
      .from('work_logs')
      .select('id, work_date, worked, shift_type')
      .order('work_date', { ascending: false })
      .limit(60)

    if (error) {
      toast.error('No se pudieron cargar los registros')
    } else {
      recentLogs.value = (data || []).map((row) => ({
        ...row,
        shift_type: normalizeShiftType(row),
      }))
    }
    loading.value = false
  }

  async function loadMonthLogs(year = selectedYear.value, month = selectedMonth.value) {
    loadingMonth.value = true
    const { start, end } = getMonthRange(year, month)

    const { data, error } = await supabase
      .from('work_logs')
      .select('id, work_date, worked, shift_type')
      .gte('work_date', start)
      .lte('work_date', end)
      .order('work_date', { ascending: true })

    if (error) {
      toast.error('No se pudo cargar el calendario del mes')
    } else {
      monthLogs.value = (data || []).map((row) => ({
        ...row,
        shift_type: normalizeShiftType(row),
      }))
    }
    loadingMonth.value = false
  }

  function changeMonth(delta) {
    const next = new Date(selectedYear.value, selectedMonth.value + delta, 1)
    selectedYear.value = next.getFullYear()
    selectedMonth.value = next.getMonth()
    loadMonthLogs(selectedYear.value, selectedMonth.value)
  }

  function syncLocalLog(savedRow) {
    const normalized = {
      ...savedRow,
      shift_type: normalizeShiftType(savedRow),
    }

    const rIdx = recentLogs.value.findIndex((item) => item.work_date === normalized.work_date)
    if (rIdx >= 0) {
      recentLogs.value[rIdx] = { ...recentLogs.value[rIdx], ...normalized }
    } else {
      recentLogs.value.unshift(normalized)
    }

    const mIdx = monthLogs.value.findIndex((item) => item.work_date === normalized.work_date)
    if (mIdx >= 0) {
      monthLogs.value[mIdx] = { ...monthLogs.value[mIdx], ...normalized }
    }
  }

  // Soporta tanto `handleAnswer('full' | 'half' | 'none', date)` como booleano `true | false`
  async function handleAnswer(shiftOrWorked, workDate = today.value) {
    if (savingDate.value) return false
    savingDate.value = workDate

    const shiftType = normalizeShiftType(shiftOrWorked)
    const worked = isWorkedShift(shiftType)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user?.id) {
        const { data, error } = await supabase
          .from('work_logs')
          .upsert(
            {
              user_id: user.id,
              work_date: workDate,
              worked,
              shift_type: shiftType,
            },
            { onConflict: 'user_id,work_date' }
          )
          .select('id, work_date, worked, shift_type')
          .single()

        if (error) throw error
        syncLocalLog(data)
      } else {
        await saveWorkLog(worked, workDate)
      }

      const labelMap = {
        full: 'Día completo',
        half: 'Medio día',
        none: 'No trabajado',
      }
      toast.success(`Guardado: ${labelMap[shiftType]} (${workDate})`)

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