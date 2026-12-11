import { ref } from 'vue'
import { toast } from 'vue3-toastify'

const DEFAULT_FULL_DAY = 60000
const DEFAULT_HALF_DAY = 35000
const TIME_ZONE = 'America/Bogota'

export function formatCop(amount) {
  const value = Number(amount || 0)
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(value)
}

export function getBogotaTodayParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const formatted = formatter.format(date) // YYYY-MM-DD
  const [yearStr, monthStr, dayStr] = formatted.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr)
  const day = Number(dayStr)
  const lastDayOfMonth = new Date(year, month, 0).getDate()

  return {
    isoDate: formatted,
    year,
    month,
    day,
    lastDayOfMonth,
  }
}

export function getDefaultFortnight(dayOfMonth) {
  // Si es día 15 o menor, apunta a 1-15; si es 16 o mayor (incluyendo 30 y 31), apunta a 16-fin de mes
  return dayOfMonth <= 15 ? 'first' : 'second'
}

export function usePayRates(supabase, user) {
  const fullDayAmount = ref(DEFAULT_FULL_DAY)
  const halfDayAmount = ref(DEFAULT_HALF_DAY)
  const loadingRates = ref(false)
  const savingRates = ref(false)

  async function fetchRates() {
    if (!user.value?.id) return
    loadingRates.value = true
    try {
      const { data, error } = await supabase
        .from('pay_rates')
        .select('full_day_amount, half_day_amount')
        .eq('user_id', user.value.id)
        .maybeSingle()

      if (error) throw error

      if (data) {
        fullDayAmount.value = Number(data.full_day_amount ?? DEFAULT_FULL_DAY)
        halfDayAmount.value = Number(data.half_day_amount ?? DEFAULT_HALF_DAY)
      } else {
        fullDayAmount.value = DEFAULT_FULL_DAY
        halfDayAmount.value = DEFAULT_HALF_DAY
      }
    } catch (err) {
      console.error('Error cargando tarifas:', err)
    } finally {
      loadingRates.value = false
    }
  }

  async function saveRates(newFullDay, newHalfDay) {
    if (!user.value?.id) return false

    const fullVal = Number(newFullDay)
    const halfVal = Number(newHalfDay)

    if (!Number.isFinite(fullVal) || fullVal < 0 || !Number.isFinite(halfVal) || halfVal < 0) {
      toast.warning('Ingresa valores válidos (0 o mayores) para día completo y medio día.')
      return false
    }

    savingRates.value = true
    try {
      const { error } = await supabase.from('pay_rates').upsert(
        {
          user_id: user.value.id,
          full_day_amount: Math.round(fullVal),
          half_day_amount: Math.round(halfVal),
          currency: 'COP',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )

      if (error) throw error

      fullDayAmount.value = Math.round(fullVal)
      halfDayAmount.value = Math.round(halfVal)
      toast.success('Tarifas guardadas correctamente.')
      return true
    } catch (err) {
      console.error('Error guardando tarifas:', err)
      toast.error('No se pudieron guardar las tarifas.')
      return false
    } finally {
      savingRates.value = false
    }
  }

  function getShiftAmount(shiftType) {
    if (shiftType === 'full') return Number(fullDayAmount.value || 0)
    if (shiftType === 'half') return Number(halfDayAmount.value || 0)
    return 0
  }

  function getFortnightSummary(logs, { year, month, period = 'first', lastDayOfMonth = 30 }) {
    const startDay = period === 'first' ? 1 : 16
    const endDay = period === 'first' ? 15 : lastDayOfMonth

    const mm = String(month).padStart(2, '0')
    const startIso = `${year}-${mm}-${String(startDay).padStart(2, '0')}`
    const endIso = `${year}-${mm}-${String(endDay).padStart(2, '0')}`

    // Filtrar solo registros dentro del rango de la quincena que SÍ fueron trabajados ('full' o 'half')
    const workedLogs = (logs || [])
      .filter((item) => {
        const d = item.work_date
        const isWorked = item.shift_type === 'full' || item.shift_type === 'half'
        return isWorked && d >= startIso && d <= endIso
      })
      .sort((a, b) => a.work_date.localeCompare(b.work_date))
      .map((item) => {
        const amount = getShiftAmount(item.shift_type)
        return {
          ...item,
          amount,
          label: item.shift_type === 'full' ? 'Día completo' : 'Medio día',
        }
      })

    const fullDaysCount = workedLogs.filter((x) => x.shift_type === 'full').length
    const halfDaysCount = workedLogs.filter((x) => x.shift_type === 'half').length
    const totalAmount = workedLogs.reduce((acc, item) => acc + item.amount, 0)

    return {
      period,
      startDay,
      endDay,
      startIso,
      endIso,
      workedLogs,
      fullDaysCount,
      halfDaysCount,
      totalDaysWorked: workedLogs.length,
      totalAmount,
    }
  }

  function buildWhatsAppSummary(summary, month, year) {
    const mm = String(month).padStart(2, '0')
    const startFormatted = `${String(summary.startDay).padStart(2, '0')}/${mm}/${year}`
    const endFormatted = `${String(summary.endDay).padStart(2, '0')}/${mm}/${year}`

    const lines = [
      `*Resumen quincena (${startFormatted} - ${endFormatted})*`,
      ...(summary.workedLogs.length > 0
        ? summary.workedLogs.map((entry) => {
            const [, , dayPart] = entry.work_date.split('-')
            return `• ${dayPart}/${mm}/${year}: ${entry.label} (${formatCop(entry.amount)})`
          })
        : ['• Sin días trabajados registrados en este periodo']),
      '',
      `*Total a pagar: ${formatCop(summary.totalAmount)}*`,
    ]

    return lines.join('\n')
  }

  async function copyWhatsAppSummary(summary, month, year) {
    const text = buildWhatsAppSummary(summary, month, year)
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Resumen copiado para pegar en WhatsApp.')
      return true
    } catch {
      // Respaldo si el navegador bloquea el portapapeles directo
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      try {
        document.execCommand('copy')
        toast.success('Resumen copiado para pegar en WhatsApp.')
        return true
      } catch {
        toast.error('No se pudo copiar automáticamente.')
        return false
      } finally {
        document.body.removeChild(textarea)
      }
    }
  }

  return {
    fullDayAmount,
    halfDayAmount,
    loadingRates,
    savingRates,
    fetchRates,
    saveRates,
    getShiftAmount,
    getFortnightSummary,
    buildWhatsAppSummary,
    copyWhatsAppSummary,
  }
}