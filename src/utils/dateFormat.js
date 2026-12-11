export function parseLocalDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function formatDateKey(year, monthIndex, day) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function formatFullToday(dateStr) {
  return new Intl.DateTimeFormat('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(parseLocalDate(dateStr))
}

export function formatShortDate(dateStr) {
  return new Intl.DateTimeFormat('es-CO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(parseLocalDate(dateStr))
}

export function formatLongDate(dateStr) {
  return new Intl.DateTimeFormat('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parseLocalDate(dateStr))
}

export function formatMonthTitle(year, monthIndex) {
  const raw = new Intl.DateTimeFormat('es-CO', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, monthIndex, 1))
  return raw.replace(' de ', ' ')
}

export function formatMonthNameLower(dateStr) {
  return new Intl.DateTimeFormat('es-CO', {
    month: 'long',
  })
    .format(parseLocalDate(dateStr))
    .toLowerCase()
}

export function getMonthRange(year, monthIndex) {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate()
  return {
    start: formatDateKey(year, monthIndex, 1),
    end: formatDateKey(year, monthIndex, lastDay),
    daysInMonth: lastDay,
  }
}

export function resolveLogShift(log) {
  if (!log) return null
  if (log.shift_type === 'full' || log.shift_type === 'half' || log.shift_type === 'none') {
    return log.shift_type
  }
  if (typeof log.worked === 'boolean') {
    return log.worked ? 'full' : 'none'
  }
  return null
}

/**
 * Genera celdas del mes empezando en Lunes (L M M J V S D)
 */
export function buildMonthCells(year, monthIndex, logsMap, todayStr) {
  const firstDayOfWeek = new Date(year, monthIndex, 1).getDay() // 0 = Dom, 1 = Lun...
  const leadingEmpty = (firstDayOfWeek + 6) % 7 // Convertir para que Lunes sea 0
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()

  const cells = []

  for (let i = 0; i < leadingEmpty; i++) {
    cells.push({ type: 'empty', key: `empty-${i}` })
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = formatDateKey(year, monthIndex, day)
    const log = logsMap.get(dateKey) || null
    const isToday = dateKey === todayStr
    const isFuture = dateKey > todayStr
    const shiftType = resolveLogShift(log)

    let status = 'unlogged' // pasado sin registro
    if (shiftType) {
      status = shiftType // 'full' | 'half' | 'none'
    } else if (isToday) {
      status = 'today-pending'
    } else if (isFuture) {
      status = 'future'
    }

    cells.push({
      type: 'day',
      key: dateKey,
      day,
      dateKey,
      isToday,
      isFuture,
      status,
      shiftType,
      log,
    })
  }

  return cells
}