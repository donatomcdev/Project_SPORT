"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Check, Lock, Mail, Phone, User } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";

import { FormAlert } from "@/components/forms/form-alert";
import { IconField } from "@/components/forms/icon-field";
import { Button } from "@/components/ui/button";
import { signUpWithEmail } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";
import { registerSchema, type RegisterInput } from "@/lib/validation/auth";

import { AuthDivider } from "./auth-shell";
import { GoogleButton } from "./google-button";

export function RegisterForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? undefined;
  const [serverError, setServerError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", phone: "", email: "", password: "" },
  });
  const accepted = useWatch({ control, name: "acceptTerms" });

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    startTransition(async () => {
      const result = await signUpWithEmail(values, next);
      if (!result) return;
      if (result.ok) setSentMessage(result.message ?? null);
      else setServerError(result.error);
    });
  });

  const loginHref = next ? `/login?next=${encodeURIComponent(next)}` : "/login";

  if (sentMessage) {
    return (
      <div className="flex flex-col gap-4">
        <FormAlert tone="success">{sentMessage}</FormAlert>
        <p className="text-sm text-ink-500">
          ¿No te llegó? Revisa la carpeta de spam o vuelve a registrarte en unos minutos.
        </p>
        <Link href={loginHref} className="text-sm font-semibold text-green-700 hover:underline">
          Ir a ingresar
        </Link>
      </div>
    );
  }

  return (
    <>
      <GoogleButton label="Registrarme con Google" next={next} />
      <AuthDivider />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {serverError && <FormAlert tone="error">{serverError}</FormAlert>}
        <IconField
          label="Nombre completo"
          icon={User}
          autoComplete="name"
          placeholder="Víctor Cuevas"
          error={errors.fullName?.message}
          {...register("fullName")}
        />
        <IconField
          label="Celular"
          icon={Phone}
          prefix="+591"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="7123 4567"
          hint="Te avisamos por WhatsApp sobre tu reserva."
          error={errors.phone?.message}
          {...register("phone")}
        />
        <IconField
          label="Correo electrónico"
          icon={Mail}
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="tucorreo@gmail.com"
          error={errors.email?.message}
          {...register("email")}
        />
        <IconField
          label="Contraseña"
          icon={Lock}
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          hint="Mínimo 8 caracteres."
          error={errors.password?.message}
          {...register("password")}
        />
        <div className="flex flex-col gap-1.5">
          <label className="flex cursor-pointer items-start gap-2.5">
            <input type="checkbox" className="peer sr-only" {...register("acceptTerms")} />
            <span
              aria-hidden
              className={cn(
                "flex size-[22px] shrink-0 items-center justify-center rounded-md border-[1.5px] transition-colors",
                "peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
                accepted ? "border-green-600 bg-green-600 text-white" : "border-ink-300 bg-white",
              )}
            >
              {accepted && <Check className="size-3.5" strokeWidth={3} />}
            </span>
            <span className="text-xs leading-[1.4] text-ink-700">
              Acepto las{" "}
              <Link href="/cancha#reglas" className="text-green-700 underline-offset-2 hover:underline">
                reglas de la cancha
              </Link>{" "}
              y la{" "}
              <Link href="/cancha#cancelacion" className="text-green-700 underline-offset-2 hover:underline">
                política de cancelación
              </Link>
              .
            </span>
          </label>
          {errors.acceptTerms && (
            <p className="text-xs text-state-noshow">{errors.acceptTerms.message}</p>
          )}
        </div>
        <Button type="submit" size="xl" className="w-full" disabled={pending}>
          {pending ? "Creando cuenta…" : "Crear cuenta"}
          {!pending && <ArrowRight aria-hidden />}
        </Button>
      </form>
      <p className="flex justify-center gap-1 text-sm text-ink-500">
        ¿Ya tienes cuenta?
        <Link href={loginHref} className="font-semibold text-brand-red hover:underline">
          Ingresa
        </Link>
      </p>
    </>
  );
}
