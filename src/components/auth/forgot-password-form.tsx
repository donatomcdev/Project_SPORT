"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import { FormAlert } from "@/components/forms/form-alert";
import { IconField } from "@/components/forms/icon-field";
import { Button } from "@/components/ui/button";
import { requestPasswordReset } from "@/lib/actions/auth";
import { forgotPasswordSchema, type ForgotPasswordInput } from "@/lib/validation/auth";

export function ForgotPasswordForm() {
  const [result, setResult] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      const r = await requestPasswordReset(values);
      setResult(r.ok ? { tone: "success", text: r.message ?? "" } : { tone: "error", text: r.error });
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {result && <FormAlert tone={result.tone}>{result.text}</FormAlert>}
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
      <Button type="submit" size="xl" className="w-full" disabled={pending}>
        {pending ? "Enviando…" : "Enviar enlace"}
      </Button>
      <Link href="/login" className="text-center text-sm font-semibold text-green-700 hover:underline">
        Volver a ingresar
      </Link>
    </form>
  );
}
