-- Run outside a transaction. The default chronological feed uses one seek per source.
CREATE INDEX CONCURRENTLY IF NOT EXISTS fce_applications_crm_newest
  ON public.fce_applications ((coalesce(created_at, '-infinity'::timestamptz)) DESC, id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS fce_external_orders_crm_newest
  ON public.fce_external_orders ((coalesce(created_at, '-infinity'::timestamptz)) DESC, id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS aet_core_applications_crm_newest
  ON public.aet_core_applications ((coalesce(created_at, '-infinity'::timestamptz)) DESC, id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS fce_educations_crm_application
  ON public.fce_educations (application_id, id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS aet_core_educations_crm_application
  ON public.aet_core_educations (application_id, id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS aet_core_payments_crm_application
  ON public.aet_core_payments (application_id, (payment_status='paid') DESC NULLS LAST, paid_at DESC NULLS LAST, id);
