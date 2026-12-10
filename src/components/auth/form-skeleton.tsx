/** Placeholder while a form that reads the URL streams in. */
export function FormSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div className="flex animate-pulse flex-col gap-4" aria-hidden>
      <div className="h-13 rounded-xl bg-ink-100" />
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="flex flex-col gap-1.5">
          <div className="h-4 w-32 rounded bg-ink-100" />
          <div className="h-13 rounded-xl bg-ink-100" />
        </div>
      ))}
      <div className="h-13 rounded-xl bg-ink-200" />
    </div>
  );
}
