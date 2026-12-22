-- Apply before deploying the JHA UI. Retain the validator's ACL and all other rules.
do $migration$
declare
  src text := pg_get_functiondef('installation_private.validate_v1(boolean,jsonb,integer)'::regprocedure);
  pattern text := '(\["Q([1-9]|1[0-9]|2[0-2])", "[^"]+", )\["Yes", "No"\]';
begin
  if (select count(*) from regexp_matches(src, pattern, 'g')) <> 22 then
    raise exception 'Unexpected JHA screening definition';
  end if;
  execute regexp_replace(src, pattern, '\1["Yes", "No", "N/A"]', 'g');
end
$migration$;
