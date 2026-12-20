export function DemoBanner({ wide = false }: { wide?: boolean }) {
  return (
    <div
      role="note"
      className={
        wide
          ? 'shrink-0 border-b border-line bg-tint px-4 py-1.5 text-center text-[11px] font-medium text-ink-2'
          : 'shrink-0 border-b border-line/70 bg-tint py-1 text-center text-[11px] font-medium text-ink-2'
      }
    >
      Prototipe · Data simulasi
    </div>
  );
}
