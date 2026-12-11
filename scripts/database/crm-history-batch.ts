import { historyProjection } from '../../lib/crm/history-projection';
import { WORKSPACE_BATCH_SIZE } from '../../lib/crm/contracts';

// Only fixed SQL fragments enter format(). Employee identity and all request values
// remain bound parameters. A custom plan can use each source's chronological index.
const limit = WORKSPACE_BATCH_SIZE + 1;
const sources = {formal:'public.fce_applications',external:'public.fce_external_orders',preeval:'public.aet_core_applications'};
const sourceKeys = (kind: keyof typeof sources) => `
  (SELECT kind,id,name,created_at FROM
     (SELECT '${kind}'::text AS kind,id,created_at FROM ${sources[kind]}) b
     CROSS JOIN LATERAL (SELECT h.name FROM eligible h WHERE h.kind=b.kind AND h.id=b.id LIMIT 1) matched
    WHERE %1$s ORDER BY %2$s LIMIT ${limit})`;

export const historyBatchMigration = `
BEGIN;
CREATE OR REPLACE VIEW aet_private.crm_history_feed_records AS ${historyProjection};
REVOKE ALL ON aet_private.crm_history_feed_records FROM PUBLIC, anon, authenticated, aet_runtime;

CREATE OR REPLACE FUNCTION aet.crm_history_batch(employee uuid, opts jsonb)
RETURNS SETOF aet_private.crm_history_feed_records
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $batch$
DECLARE
  oldest boolean := opts->>'sort'='oldest';
  time_key text := CASE WHEN oldest THEN 'coalesce(created_at,''infinity''::timestamptz)'
    ELSE 'coalesce(created_at,''-infinity''::timestamptz)' END;
  boundary text := 'true';
  ordering text := time_key || CASE WHEN oldest THEN ' ASC' ELSE ' DESC' END || ',kind,id';
BEGIN
  IF opts ? 'id' THEN
    boundary := format('(%1$s %2$s $3 AND (%1$s <> $3 OR (kind,id) > ($2->>''kind'',($2->>''id'')::uuid)))',
      time_key, CASE WHEN oldest THEN '>=' ELSE '<=' END);
    IF opts->>'sort'='name' THEN
      boundary := '(lower(name) > $2->>''name'' OR (lower(name) = $2->>''name'' AND ' || boundary || '))';
    END IF;
  END IF;
  IF opts->>'sort'='name' THEN ordering := 'lower(name),' || ordering; END IF;
  RETURN QUERY EXECUTE format($query$
    WITH eligible AS NOT MATERIALIZED (
      SELECT h.* FROM aet_private.crm_history_feed_records h
      WHERE EXISTS (SELECT FROM aet_private.staff_accounts s WHERE s.auth_user_id=$1 AND s.active
        AND (h.office=ANY(s.offices) OR h.office IS NULL AND s.include_unassigned))
        AND NOT EXISTS (SELECT FROM aet.aet_core_applications c WHERE c.id=h.id
          AND ((h.kind='formal' AND c.primary_service='evaluation') OR (h.kind='preeval' AND c.primary_service='pre-evaluation')))
        AND ($2->>'office'='all' OR h.office=$2->>'office' OR ($2->>'office'='unassigned' AND h.office IS NULL))
        AND CASE $2->>'view' WHEN 'applications' THEN true WHEN 'equivalency' THEN h.kind='preeval'
          WHEN 'formal' THEN h.kind IN ('formal','external') ELSE false END
        AND CASE $2->>'filter' WHEN 'all' THEN true WHEN 'paid' THEN h.payment_status='paid'
          WHEN 'completed' THEN h.status='completed' WHEN 'processing' THEN h.status IN ('processing','reviewing')
          WHEN 'attention' THEN h.status NOT IN ('completed','cancelled') AND (h.status IN ('submitted','reviewing','needs_information')
            OR h.payment_status IN ('unpaid','pending')) ELSE false END
        AND ($2->>'q'='' OR strpos(lower(concat_ws(' ',h.name,h.email,h.id::text,h.service,h.office,h.educations::text,
          CASE h.office WHEN 'Boston' THEN 'BOS' WHEN 'New York' THEN 'NYC' WHEN 'Miami' THEN 'MIA'
            WHEN 'San Francisco' THEN 'SF' WHEN 'Los Angeles' THEN 'LA' END)),lower($2->>'q'))>0)
    ), keys AS MATERIALIZED (
      SELECT * FROM (${sourceKeys('formal')} UNION ALL ${sourceKeys('external')} UNION ALL ${sourceKeys('preeval')}) candidates
      ORDER BY %2$s LIMIT ${limit}
    )
    SELECT h.* FROM keys k CROSS JOIN LATERAL (
      SELECT r.* FROM aet_private.crm_history_feed_records r WHERE r.kind=k.kind AND r.id=k.id LIMIT 1
    ) h
  $query$, boundary, ordering)
  USING employee,opts,coalesce((opts->>'time')::timestamptz,CASE WHEN oldest THEN 'infinity'::timestamptz ELSE '-infinity'::timestamptz END);
END
$batch$;
REVOKE ALL ON FUNCTION aet.crm_history_batch(uuid,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION aet.crm_history_batch(uuid,jsonb) TO aet_runtime;
COMMIT;`;
