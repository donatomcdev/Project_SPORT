"use client";

import { Eye, EyeOff, type LucideIcon } from "lucide-react";
import { useId, useState } from "react";

import { cn } from "@/lib/utils";

type IconFieldProps = Omit<React.ComponentProps<"input">, "id"> & {
  label: string;
  icon: LucideIcon;
  /** Fixed text before the value, e.g. "+591". */
  prefix?: string;
  hint?: string;
  error?: string;
};

/**
 * Input from Figma (Componentes · Input): 52 px, leading icon, states
 * Normal / Foco (green border) / Error (red border + message).
 * Password inputs get a show/hide toggle.
 */
export function IconField({
  label,
  icon: Icon,
  prefix,
  hint,
  error,
  type = "text",
  className,
  ...inputProps
}: IconFieldProps) {
  const id = useId();
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm leading-[1.35] font-semibold text-ink-700">
        {label}
      </label>
      <div
        className={cn(
          "flex h-13 items-center gap-2.5 rounded-xl border-[1.5px] bg-white px-3.5 transition-colors",
          "focus-within:border-2 focus-within:border-green-600",
          error ? "border-2 border-state-noshow focus-within:border-state-noshow" : "border-ink-200",
        )}
      >
        <Icon
          className={cn("size-5 shrink-0", error ? "text-state-noshow-ink" : "text-ink-500")}
          aria-hidden
        />
        {prefix && <span className="text-base text-ink-700">{prefix}</span>}
        <input
          id={id}
          type={isPassword && showPassword ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="h-full min-w-0 flex-1 bg-transparent text-base text-ink-900 outline-none placeholder:text-ink-500"
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={showPassword}
            className="-mr-2 flex size-11 items-center justify-center rounded-full text-ink-500 hover:text-ink-900"
          >
            {showPassword ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-xs leading-[1.4] text-state-noshow-ink">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs leading-[1.4] text-ink-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
