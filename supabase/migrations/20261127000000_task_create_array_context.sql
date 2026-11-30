-- Read-only projection for new ordinary Tasks. The existing CAS/wire writer is unchanged.
begin;
create or replace function public.kpi_task_create_array_context(p_task_id text)
returns table(revision bigint,updated_at timestamptz,source_mode text,state jsonb,
  task_versions jsonb,full_task_ids jsonb,cold_fields jsonb,eligible boolean,create_array_projection jsonb)
language plpgsql stable security definer set search_path='' as $$
declare s public.kpi_shared_state%rowtype; m public.kpi_task_storage_state%rowtype;
  feed jsonb; audit jsonb; acknowledgements integer; event_start bigint; ack_end bigint; projected jsonb;
  fields text[]:=array['id','kind','taskKind','assignedById','assignedAt','responseStatus','responseAt',
    'ownerId','collaboratorId','collaboratorIds','gpmbWorkflowId','gpmbStepId','projectId','projectName','category',
    'recurrence','periodicity','recurrenceSourceId','recurrenceSeriesId','recurrenceStoppedAt','recurrenceStopDate',
    'status','completionReviewStatus','dependencyIds'];
begin
  if coalesce(p_task_id,'')='' or length(p_task_id)>150 then
    raise exception 'Invalid Task creation ID.' using errcode='22023'; end if;
  select * into s from public.kpi_shared_state where id='primary';
  select * into m from public.kpi_task_storage_state where id='primary';
  if s.revision is null or m.schema_version is distinct from 2 or m.shared_revision is distinct from s.revision
    or m.source_mode not in ('snapshot','record-primary') or not public.kpi_task_metadata_ready() then
    raise exception 'Task creation storage is not synchronized.' using errcode='KPT01'; end if;
  feed:=s.state->'notifications'; audit:=s.state->'activityLog';
  if m.source_mode<>'record-primary' or exists(select 1 from public.tasks t where t.id=p_task_id)
    or jsonb_typeof(feed) is distinct from 'array' or jsonb_typeof(audit) is distinct from 'array'
    or jsonb_array_length(feed)>10000 or jsonb_array_length(audit)>10000 then
    return query select s.revision,s.updated_at,m.source_mode,null::jsonb,null::jsonb,null::jsonb,to_jsonb(fields),false,null::jsonb;
    return;
  end if;
  -- The append helper partitions acknowledgements before the retained events.
  -- Older/malformed feeds use the unchanged complete reader instead.
  if exists(select 1 from jsonb_array_elements(feed) n where jsonb_typeof(n) is distinct from 'object'
    or coalesce(n->>'notificationType','') not in ('event','acknowledgement')) then
    return query select s.revision,s.updated_at,m.source_mode,null::jsonb,null::jsonb,null::jsonb,to_jsonb(fields),false,null::jsonb;
    return;
  end if;
  select count(*) filter(where n.value->>'notificationType'='acknowledgement')::integer,
    min(n.i) filter(where n.value->>'notificationType'='event'),
    max(n.i) filter(where n.value->>'notificationType'='acknowledgement')
    into acknowledgements,event_start,ack_end from jsonb_array_elements(feed) with ordinality n(value,i);
  if coalesce(ack_end,0)>=coalesce(event_start,jsonb_array_length(feed)+1) then
    return query select s.revision,s.updated_at,m.source_mode,null::jsonb,null::jsonb,null::jsonb,to_jsonb(fields),false,null::jsonb;
    return;
  end if;
  projected:=(s.state-array['tasks','notifications','activityLog'])||jsonb_build_object(
    'notifications','[]'::jsonb,'activityLog',
    (select coalesce(jsonb_agg(a.value order by a.i),'[]'::jsonb) from jsonb_array_elements(audit) with ordinality a(value,i)
      where a.value->>'action'='Tự tạo định kỳ'));
  return query select s.revision,s.updated_at,m.source_mode,
    projected||jsonb_build_object('tasks',coalesce(jsonb_agg((select coalesce(jsonb_object_agg(e.key,e.value),'{}'::jsonb)
      from jsonb_each(t.command_metadata) e where e.key=any(fields)) order by t.position_index,t.id),'[]'::jsonb)),
    coalesce(jsonb_object_agg(t.id,t.row_version),'{}'::jsonb),'[]'::jsonb,to_jsonb(fields),true,
    jsonb_build_object('version',1,'activityLog',jsonb_build_object('length',jsonb_array_length(audit),
      'base_hash',encode(sha256(convert_to(audit::text,'UTF8')),'hex')),
      'notifications',jsonb_build_object('length',jsonb_array_length(feed),'acknowledgements',acknowledgements,
      'base_hash',encode(sha256(convert_to(feed::text,'UTF8')),'hex')))
    from public.tasks t;
end $$;
revoke all on function public.kpi_task_create_array_context(text) from public,anon,authenticated;
grant execute on function public.kpi_task_create_array_context(text) to service_role;
commit;
