import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";

/**
 * Profile photo, or the person's initials when there is none.
 * `className` sets size, colors and font of the initials circle.
 */
export function Avatar({
  url,
  name,
  email,
  className,
}: {
  url?: string | null;
  name: string;
  email?: string;
  className?: string;
}) {
  return (
    <span className={cn("relative flex shrink-0 items-center justify-center overflow-hidden rounded-full", className)}>
      {initials(name, email)}
      {url && (
        // eslint-disable-next-line @next/next/no-img-element -- Google or Supabase Storage URL
        <img
          src={url}
          alt=""
          referrerPolicy="no-referrer"
          loading="lazy"
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </span>
  );
}
