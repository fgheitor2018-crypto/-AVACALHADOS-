export function SectionEmpty({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="rounded-xl border border-white/15 bg-navy-800 p-5">
      <h3 className="font-display text-xl font-bold">{title}</h3>
      <p className="mt-1 text-sm text-white/70">{hint}</p>
    </div>
  );
}
