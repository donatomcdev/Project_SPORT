-- Admin can delete a customer's account (RF-14 extension).
-- The booking history stays for the reports, anonymized as "Cliente eliminado";
-- the profile, login and notifications are removed.
create or replace function public.delete_customer(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.user_role;
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede eliminar cuentas';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'No puedes eliminar tu propia cuenta';
  end if;

  select role into v_role from public.profiles where id = p_user_id;
  if not found then
    raise exception 'Cliente no encontrado';
  end if;
  if v_role <> 'customer' then
    raise exception 'Primero quítale el rol de empleado o administrador';
  end if;
  if exists (
    select 1 from public.bookings
    where customer_id = p_user_id and status in ('pending', 'confirmed') and ends_at > now()
  ) then
    raise exception 'Tiene reservas próximas. Cancélalas antes de eliminar la cuenta.';
  end if;

  -- Keep past bookings (income, cancellations, occupancy) without personal data.
  update public.bookings
     set guest_name = 'Cliente eliminado', guest_phone = null
   where customer_id = p_user_id;
  update public.recurring_bookings
     set guest_name = 'Cliente eliminado', guest_phone = null, is_active = false
   where customer_id = p_user_id;

  -- Cascades to profiles and notifications; other references become null.
  delete from auth.users where id = p_user_id;
end;
$$;

revoke execute on function public.delete_customer(uuid) from public, anon;
grant execute on function public.delete_customer(uuid) to authenticated;
