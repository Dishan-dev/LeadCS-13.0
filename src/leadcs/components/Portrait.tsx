/** Editorial placeholder portrait, shown until a real photo is supplied. */
export function PortraitPlaceholder({ name, seed = 0 }: { name: string; seed?: number }) {
  const tones: [string, string][] = [
    ['#3a2414', '#a8722e'],
    ['#24160d', '#8c5214'],
    ['#2b2418', '#b5793a'],
    ['#33201a', '#b63b24'],
  ];
  const [from, to] = tones[seed % tones.length];
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
  return (
    <div
      aria-hidden="true"
      className="relative grid h-full w-full place-items-center overflow-hidden"
      style={{ background: `radial-gradient(120% 80% at 70% 18%, rgba(255,243,207,0.28), transparent 60%), linear-gradient(170deg, ${from}, ${to})` }}
    >
      <span className="font-editorial text-[clamp(2.6rem,6vw,4.5rem)] italic leading-none text-papyrus/80">{initials}</span>
      <span className="absolute inset-x-0 bottom-[9%] text-center font-nav text-[9px] uppercase tracking-[0.32em] text-papyrus/55">Portrait</span>
    </div>
  );
}
