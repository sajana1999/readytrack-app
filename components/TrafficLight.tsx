// Decorative animated traffic light (red, amber, green glow one after another)
export default function TrafficLight() {
  const lights = [
    { c: 'bg-red-600', glow: 'rgba(220,38,38,0.75)', d: '0s' },
    { c: 'bg-amber-400', glow: 'rgba(251,191,36,0.75)', d: '1s' },
    { c: 'bg-emerald-500', glow: 'rgba(16,185,129,0.75)', d: '2s' },
  ];
  return (
    <div aria-hidden className="mx-auto flex w-28 flex-col items-center gap-3 rounded-[2rem] bg-slate-800 p-4 shadow-2xl ring-4 ring-slate-700">
      {lights.map((l) => (
        <span key={l.c} className={`rt-light h-16 w-16 rounded-full ${l.c}`}
          style={{ animationDelay: l.d, '--glow': l.glow } as React.CSSProperties} />
      ))}
    </div>
  );
}
