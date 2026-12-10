"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, MessageCircle, Phone, User } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormAlert } from "@/components/forms/form-alert";
import { IconField } from "@/components/forms/icon-field";
import { Button } from "@/components/ui/button";
import { updateProfile } from "@/lib/actions/auth";
import { profileSchema, type ProfileInput } from "@/lib/validation/auth";

type ProfileFormProps = {
  defaultValues: ProfileInput;
  /** After saving, go here (Completar perfil). Without it, stay and show a toast. */
  next?: string;
  submitLabel: string;
};

/** Name + phone form, used by /perfil/completar (C5) and /perfil/editar. */
export function ProfileForm({ defaultValues, next, submitLabel }: ProfileFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileInput>({ resolver: zodResolver(profileSchema), defaultValues });

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    startTransition(async () => {
      const result = await updateProfile(values, next);
      if (!result) return;
      if (result.ok) toast.success(result.message ?? "Datos guardados.");
      else setServerError(result.error);
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-1 flex-col gap-4">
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
        hint="Escribe tus 8 dígitos. Ejemplo: 7123 4567"
        error={errors.phone?.message}
        {...register("phone")}
      />
      <div className="flex items-start gap-2.5 rounded-xl bg-green-50 px-3 py-2.5 text-xs leading-[1.4] text-green-700">
        <MessageCircle className="size-[18px] shrink-0" aria-hidden />
        <p>Solo lo usamos para tus reservas. No enviamos publicidad.</p>
      </div>
      <Button type="submit" size="xl" className="mt-auto w-full" disabled={pending}>
        {pending ? "Guardando…" : submitLabel}
        {!pending && <ArrowRight aria-hidden />}
      </Button>
    </form>
  );
}
