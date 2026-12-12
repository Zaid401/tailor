-- =============================================================================
-- TailorDesk — explicit table privileges for signed-in users
--
-- Newer hosted Supabase projects no longer grant table privileges to the
-- `authenticated` role by default, so every table the app touches is granted
-- explicitly here. These grants only decide WHICH operations are possible;
-- Row Level Security still decides WHICH ROWS a user can touch (their own).
--
-- Deliberately absent, matching the RLS design:
--   * measurement_records: no DELETE (history is preserved)
--   * measurement_audit_logs: no UPDATE/DELETE (append-only)
--   * order_payments: no UPDATE (a ledger; remove and re-enter to correct)
--   * profiles: no INSERT/DELETE (managed by the auth trigger)
-- `anon` receives nothing.
-- =============================================================================

grant usage on schema public to authenticated;

grant select, update                 on public.profiles               to authenticated;
grant select, insert, update         on public.shop_settings          to authenticated;
grant select, insert, update, delete on public.customers              to authenticated;
grant select, insert, update         on public.measurement_records    to authenticated;
grant select, insert                 on public.measurement_audit_logs to authenticated;
grant select, insert, update, delete on public.orders                 to authenticated;
grant select, insert, delete         on public.order_payments         to authenticated;

grant select on public.customer_overview, public.measurement_overview, public.order_overview to authenticated;

-- Make sure anonymous visitors still have no access to any of it.
revoke all on public.profiles, public.shop_settings, public.customers,
              public.measurement_records, public.measurement_audit_logs,
              public.orders, public.order_payments,
              public.customer_overview, public.measurement_overview, public.order_overview
  from anon;
