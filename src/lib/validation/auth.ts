import { z } from "zod";

import { isValidBolivianMobile } from "@/lib/phone";

const email = z
  .string()
  .trim()
  .min(1, "Ingresa tu correo electrónico.")
  .pipe(z.email("Ingresa un correo válido."));

const newPassword = z
  .string()
  .min(8, "Mínimo 8 caracteres.")
  .max(72, "Máximo 72 caracteres.");

const fullName = z
  .string()
  .trim()
  .min(3, "Ingresa tu nombre completo.")
  .max(80, "Máximo 80 caracteres.");

const phone = z
  .string()
  .trim()
  .min(1, "Ingresa tu celular.")
  .refine(isValidBolivianMobile, "Escribe tus 8 dígitos. Ejemplo: 7123 4567");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Ingresa tu contraseña."),
});

export const registerSchema = z.object({
  fullName,
  phone,
  email,
  password: newPassword,
  acceptTerms: z.literal(true, {
    error: "Debes aceptar las reglas y la política de cancelación.",
  }),
});

export const forgotPasswordSchema = z.object({ email });

export const updatePasswordSchema = z
  .object({
    password: newPassword,
    confirmPassword: z.string().min(1, "Repite la contraseña."),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Las contraseñas no coinciden.",
  });

export const profileSchema = z.object({ fullName, phone });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type UpdatePasswordInput = z.infer<typeof updatePasswordSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
