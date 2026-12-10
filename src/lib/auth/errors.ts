/** Translates Supabase Auth errors into Spanish messages for the UI. */
export function authErrorMessage(error: { code?: string; message?: string; status?: number }): string {
  switch (error.code) {
    case "invalid_credentials":
      return "Correo o contraseña incorrectos.";
    case "email_not_confirmed":
      return "Confirma tu correo antes de ingresar. Revisa tu bandeja de entrada.";
    case "user_already_exists":
    case "email_exists":
      return "Ya existe una cuenta con ese correo. Ingresa o recupera tu contraseña.";
    case "weak_password":
      return "La contraseña es muy débil. Usa al menos 8 caracteres.";
    case "same_password":
      return "La nueva contraseña debe ser distinta de la anterior.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Demasiados intentos. Espera unos minutos y vuelve a probar.";
    case "provider_disabled":
    case "validation_failed":
      if (error.message?.toLowerCase().includes("provider")) {
        return "El ingreso con Google todavía no está habilitado.";
      }
      break;
    case "session_not_found":
    case "refresh_token_not_found":
      return "Tu sesión venció. Vuelve a ingresar.";
  }
  if (error.status === 429) {
    return "Demasiados intentos. Espera unos minutos y vuelve a probar.";
  }
  return "No pudimos completar la operación. Inténtalo de nuevo.";
}
