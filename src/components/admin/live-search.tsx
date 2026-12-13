"use client";

import { Loader2, Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { cn } from "@/lib/utils";

/**
 * Search box that updates `?q=` while typing (300 ms pause), so the server
 * page shows results without pressing Enter. Other params are kept.
 */
export function LiveSearch({
  placeholder,
  label,
  className,
  inputClassName,
}: {
  placeholder: string;
  label: string;
  className?: string;
  inputClassName?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [value, setValue] = useState(params.get("q") ?? "");
  const [pending, startTransition] = useTransition();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = setTimeout(() => {
      const next = new URLSearchParams(params.toString());
      const q = value.trim();
      if (q) next.set("q", q);
      else next.delete("q");
      if (next.toString() === params.toString()) return;
      startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
    }, 300);
    return () => clearTimeout(id);
  }, [value, params, pathname, router]);

  return (
    <div className={cn("relative", className)} role="search">
      <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-500" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
        className={cn("h-12 w-full rounded-xl pr-10 pl-12 text-base text-ink-900 outline-none placeholder:text-ink-500", inputClassName)}
      />
      {pending && <Loader2 className="absolute top-1/2 right-3.5 size-4 -translate-y-1/2 animate-spin text-ink-500" aria-hidden />}
    </div>
  );
}
