-- Read-only scalar export. No source switch, writer or business-data change.
begin;
create or replace function public.kpi_read_task_state_wire()
returns json language plpgsql stable security definer set search_path='' as $$
declare payload json;
begin
  select json_build_object(
    'revision', s.revision, 'updated_at', s.updated_at, 'source_mode', m.source_mode,
    'state', case when m.source_mode='record-primary' then (
      select json_object_agg(r.key,r.value) from (
        select e.key,e.value::json from jsonb_each(s.state-'tasks') e
        union all
        select 'tasks',coalesce(json_agg(t.data order by t.position_index,t.id),'[]'::json) from public.tasks t
      ) r
    ) else s.state::json end,
    'task_versions',(select coalesce(json_object_agg(t.id,t.row_version),'{}'::json) from public.tasks t)
  ) into payload
  from public.kpi_shared_state s join public.kpi_task_storage_state m on m.id=s.id where s.id='primary';
  return payload;
end $$;
revoke all on function public.kpi_read_task_state_wire() from public,anon,authenticated;
grant execute on function public.kpi_read_task_state_wire() to service_role;
commit;
