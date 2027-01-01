export const expected = (d) => d.status === 'Cancelled' ? 0 : Math.round(d.brokerageFixed || (d.amount * (d.brokeragePercent || 0)) / 100)
export function summary(deals, payments, expenses, month = '') {
  const sum = (list, f) => list.reduce((t, x) => t + f(x), 0)
  const inMonth = (list, key) => list.filter((x) => String(x[key]).startsWith(month))
  const received = sum(inMonth(payments, 'paidAt'), (p) => p.amount)
  const spent = sum(inMonth(expenses, 'spentAt'), (e) => e.amount)
  // Pending is all-time: money still owed, whatever month is selected.
  const pending = sum(deals.filter((d) => d.status !== 'Cancelled'), (d) =>
    Math.max(0, expected(d) - sum(payments.filter((p) => p.dealId === d.id), (p) => p.amount)))
  return { Expected: sum(deals, expected), Received: received, Pending: pending, Expenses: spent, 'Net income': received - spent }
}
