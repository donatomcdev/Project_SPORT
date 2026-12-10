import Image from "next/image";

import { cn } from "@/lib/utils";

import logo from "@/assets/brand/logo.png";

type LogoProps = {
  /** Rendered width in px; height keeps the shield's aspect ratio (604 × 830). */
  width: number;
  className?: string;
  priority?: boolean;
};

export function Logo({ width, className, priority }: LogoProps) {
  return (
    <Image
      src={logo}
      alt="Vico's Sport"
      width={width}
      height={Math.round((width * 830) / 604)}
      sizes={`${width}px`}
      priority={priority}
      className={cn("shrink-0", className)}
    />
  );
}
