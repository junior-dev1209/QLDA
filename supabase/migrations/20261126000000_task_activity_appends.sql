-- Append own Task audit entries without exporting or comparing every Task/history.
begin;
create or replace function public.kpi_append_task_activity(
  p_actor_id text,p_session_hash text,p_activities jsonb
) returns table(next_revision bigint,next_updated_at timestamptz,activities jsonb)
language plpgsql security definer set search_path='' as $$
declare s public.kpi_shared_state%rowtype; added jsonb; projected jsonb; stamp timestamptz;
  deadline timestamptz:=clock_timestamp()+interval '750 milliseconds';
begin
  if coalesce(p_actor_id,'')='' or jsonb_typeof(p_activities) is distinct from 'array'
    or jsonb_array_length(p_activities) not between 1 and 100 or octet_length(p_activities::text)>262144
    or exists(select 1 from jsonb_array_elements(p_activities) a where jsonb_typeof(a) is distinct from 'object'
      or jsonb_typeof(a->'id') is distinct from 'string' or coalesce(btrim(a->>'id'),'')=''
      or a->>'actorId' is distinct from p_actor_id or a->>'module' is distinct from 'Công việc'
      or a->>'targetType' is distinct from 'task' or coalesce(btrim(a->>'targetId'),'')='')
    or exists(select 1 from jsonb_array_elements(p_activities) a group by a->>'id' having count(*)>1) then
    raise exception 'Invalid own Task activity append.' using errcode='22023'; end if;
  loop
    select * into s from public.kpi_shared_state where id='primary' for update skip locked;
    exit when found;
    if clock_timestamp()>=deadline then raise exception 'Activity store is busy.' using errcode='KPB02'; end if;
    perform pg_sleep(0.025);
  end loop;
  perform 1 from public.kpi_sync_sessions where account_id=p_actor_id and token_hash=p_session_hash
    and expires_at>clock_timestamp() for share;
  if not found or not exists(select 1 from jsonb_array_elements(s.state->'accounts') a
    where a->>'id'=p_actor_id and coalesce(a->'disabled','false'::jsonb) in ('false','null','0','""')) then
    raise exception 'Authentication required.' using errcode='KPA01'; end if;
  if s.revision<1 or jsonb_typeof(s.state->'activityLog') is distinct from 'array'
    or not exists(select 1 from public.kpi_task_storage_state where id='primary'
      and source_mode='record-primary' and shared_revision=s.revision) then
    raise exception 'Task activity storage is not synchronized.' using errcode='KPT01'; end if;
  if exists(select 1 from jsonb_array_elements(s.state->'activityLog') old
    join jsonb_array_elements(p_activities) incoming on old->>'id'=incoming->>'id' where old is distinct from incoming) then
    raise exception 'Activity ID already contains different data.' using errcode='KPA02'; end if;
  with existing as materialized (select value from jsonb_array_elements(s.state->'activityLog'))
  select coalesce(jsonb_agg(a.value order by a.n),'[]'::jsonb) into added
    from jsonb_array_elements(p_activities) with ordinality a(value,n)
    where not exists(select 1 from existing old where old.value->>'id'=a.value->>'id');
  if jsonb_array_length(added)>0 then
    perform set_config('kpi.record_state_commit','on',true);
    update public.kpi_shared_state set state=jsonb_set(s.state,'{activityLog}',(s.state->'activityLog')||added),
      revision=s.revision+1,updated_at=clock_timestamp() where id='primary' returning * into s;
    perform set_config('kpi.record_state_commit','',true);
  end if;
  stamp:=clock_timestamp();
  select jsonb_agg(jsonb_build_object('id',a->>'id','version',s.revision,'data',a,'updated_at',stamp))
    into projected from jsonb_array_elements(p_activities) a;
  perform public.kpi_project_task_side_effects(s.revision,'[]','{}',projected,'{}','[]');
  return query select s.revision,s.updated_at,p_activities;
end $$;
revoke all on function public.kpi_append_task_activity(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.kpi_append_task_activity(text,text,jsonb) to service_role;
commit;
