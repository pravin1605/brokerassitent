export default function StatCard({ label, value }) {
  return (
    <div className="rounded-lg bg-white p-4">
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-sm text-ink/60">{label}</div>
    </div>
  )
}
