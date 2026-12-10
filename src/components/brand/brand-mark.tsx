import Link from "next/link";

import { Logo } from "./logo";

/** Logo + "VICO'S SPORT" wordmark used in headers and the admin sidebar. */
export function BrandMark({ caption, href = "/" }: { caption: string; href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 text-white">
      <Logo width={32} />
      <span className="flex flex-col">
        <span className="font-display text-xl leading-none">Vico&apos;s Sport</span>
        <span className="text-xs leading-[1.4] text-green-100">{caption}</span>
      </span>
    </Link>
  );
}
