-- Fresh Supabase projects may not inherit API grants for newly created public
-- tables. The Edge Function uses service_role; browser roles remain revoked.
grant usage on schema public to service_role;

grant select, insert, update, delete on table
  public.kpi_shared_state,
  public.kpi_sync_sessions,
  public.kpi_account_login_events,
  public.kpi_app_releases,
  public.kpi_account_daily_activity,
  public.people,
  public.tasks,
  public.task_progress_reports,
  public.evaluations,
  public.kpi_catalog,
  public.activity_log,
  public.kpi_record_projection_state,
  public.notifications,
  public.gpmb_workflows,
  public.kpi_luna_ai_request_limits
to service_role;

do $grants$
declare
  routine record;
begin
  for routine in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'kpi\_%' escape '\'
  loop
    execute format('grant execute on function %s to service_role', routine.signature);
  end loop;
end;
$grants$;
