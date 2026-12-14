
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Recupera tu cuenta"
      subtitle="Te enviamos un enlace a tu correo para que crees una contraseña nueva."
      backHref="/login"
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
