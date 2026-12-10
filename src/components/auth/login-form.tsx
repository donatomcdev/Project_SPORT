"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import { FormAlert } from "@/components/forms/form-alert";
import { IconField } from "@/components/forms/icon-field";
import { Button } from "@/components/ui/button";
import { signInWithPassword } from "@/lib/actions/auth";
import { loginSchema, type LoginInput } from "@/lib/validation/auth";

import { AuthDivider } from "./auth-shell";
import { GoogleButton } from "./google-button";

const LINK_ERROR = "El enlace venció o ya se usó. Vuelve a intentarlo.";

export function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? undefined;
  const [serverError, setServerError] = useState<string | null>(
    searchParams.get("error") === "enlace" ? LINK_ERROR : null,
  );
  const [pending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    startTransition(async () => {
      const result = await signInWithPassword(values, next);
      if (result && !result.ok) setServerError(result.error);
    });
  });

  const registerHref = next ? `/registro?next=${encodeURIComponent(next)}` : "/registro";

  return (
    <>
      <GoogleButton label="Continuar con Google" next={next} />
      <AuthDivider />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {serverError && <FormAlert tone="error">{serverError}</FormAlert>}
        <IconField
          label="Correo electrónico"
          icon={Mail}
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="tucorreo@gmail.com"
          error={errors.email?.message}
          {...register("email")}
        />
        <IconField
          label="Contraseña"
          icon={Lock}
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          error={errors.password?.message}
          {...register("password")}
        />
        <div className="flex justify-end">
          <Link
            href="/recuperar-contrasena"
            className="py-1 text-sm font-semibold text-green-700 hover:underline"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </div>
        <Button type="submit" size="xl" className="w-full" disabled={pending}>
          {pending ? "Ingresando…" : "Ingresar"}
          {!pending && <ArrowRight aria-hidden />}
        </Button>
      </form>
      <p className="mt-auto flex justify-center gap-1 pt-10 text-sm text-ink-500">
        ¿No tienes cuenta?
        <Link href={registerHref} className="font-semibold text-brand-red hover:underline">
          Regístrate
        </Link>
      </p>
    </>
  );
}
