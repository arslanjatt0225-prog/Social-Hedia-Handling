export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const TODAY_ISO = getTodayISO();

export function parseISODate(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

export function getWeekBoundsISO(refDateStr) {
  const ref = parseISODate(refDateStr);
  const dayOfWeek = ref.getDay();
  const start = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - dayOfWeek);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  return {
    start: formatDateKey(start),
    end: formatDateKey(end),
  };
}

export function shiftDateISO(dateStr, deltaDays) {
  const d = parseISODate(dateStr);
  const shifted = new Date(d.getFullYear(), d.getMonth(), d.getDate() + deltaDays);
  return formatDateKey(shifted);
}

export function getWeekDatesISO(refDateStr) {
  const { start } = getWeekBoundsISO(refDateStr);
  return Array.from({ length: 7 }, (_, i) => shiftDateISO(start, i));
}

export function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(dateStr) {
  return dateStr.slice(0, 7); // YYYY-MM
}

export function formatReadableDate(dateStr) {
  if (!dateStr) return '—';
  const date = parseISODate(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatLongDate(dateStr) {
  if (!dateStr) return '—';
  const date = parseISODate(dateStr);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMonthLabel(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year, (month || 1) - 1, 1);
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortMonthLabel(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year, (month || 1) - 1, 1);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    year: '2-digit',
  });
}

export function shiftMonthKey(monthKey, delta) {
  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year, (month || 1) - 1 + delta, 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getCalendarDays(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  const firstDayOfMonth = new Date(year, month - 1, 1);
  const startDayOfWeek = firstDayOfMonth.getDay(); // 0 (Sun) - 6 (Sat)
  const daysInMonth = new Date(year, month, 0).getDate();

  const cells = [];

  // Leading days from previous month
  const prevMonthLastDate = new Date(year, month - 1, 0);
  const prevMonthDays = prevMonthLastDate.getDate();
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const dayNum = prevMonthDays - i;
    const d = new Date(year, month - 2, dayNum);
    cells.push({
      dateKey: formatDateKey(d),
      dayNumber: dayNum,
      inCurrentMonth: false,
    });
  }

  // Days in current month
  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month - 1, day);
    cells.push({
      dateKey: formatDateKey(d),
      dayNumber: day,
      inCurrentMonth: true,
    });
  }

  // Trailing days to complete 5 or 6 full weeks
  const totalCells = cells.length <= 35 ? 35 : 42;
  let nextDay = 1;
  while (cells.length < totalCells) {
    const d = new Date(year, month, nextDay);
    cells.push({
      dateKey: formatDateKey(d),
      dayNumber: nextDay,
      inCurrentMonth: false,
    });
    nextDay++;
  }

  return cells;
}
