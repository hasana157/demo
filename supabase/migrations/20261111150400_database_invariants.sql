CREATE FUNCTION public.is_valid_order_transition(
  from_status public.order_status,
  to_status public.order_status
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE from_status
    WHEN 'pending_verification' THEN to_status IN ('confirmed', 'cancelled', 'rejected')
    WHEN 'confirmed' THEN to_status IN ('accepted', 'cancelled')
    WHEN 'accepted' THEN to_status IN ('preparing', 'cancelled')
    WHEN 'preparing' THEN to_status = 'ready'
    WHEN 'ready' THEN to_status = 'delivered'
    WHEN 'delivered' THEN to_status = 'completed'
    ELSE false
  END;
$$;

CREATE FUNCTION public.assign_restaurant_order_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(NEW.restaurant_id::text, 0)
  );
  SELECT COALESCE(MAX(o.order_number), 0) + 1
    INTO NEW.order_number
    FROM public.orders AS o
    WHERE o.restaurant_id = NEW.restaurant_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER orders_assign_order_number
BEFORE INSERT ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.assign_restaurant_order_number();

CREATE FUNCTION public.enforce_order_update_invariants()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.order_status IS DISTINCT FROM OLD.order_status
    AND NOT public.is_valid_order_transition(OLD.order_status, NEW.order_status)
  THEN
    RAISE EXCEPTION 'Invalid order status transition: % -> %',
      OLD.order_status, NEW.order_status
      USING ERRCODE = 'check_violation';
  END IF;

  IF OLD.order_status = 'pending_verification'
    AND NEW.order_status = 'confirmed'
    AND NOT EXISTS (
      SELECT 1
      FROM public.order_verifications AS verification
      WHERE verification.order_id = OLD.id
        AND verification.restaurant_id = OLD.restaurant_id
        AND verification.verified_at IS NOT NULL
    )
  THEN
    RAISE EXCEPTION 'Order cannot be confirmed without a verified challenge'
      USING ERRCODE = 'check_violation';
  END IF;

  NEW.version := OLD.version + 1;
  RETURN NEW;
END;
$$;

CREATE TRIGGER orders_enforce_update_invariants
BEFORE UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.enforce_order_update_invariants();

CREATE FUNCTION public.prevent_order_item_snapshot_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.name_snapshot IS DISTINCT FROM OLD.name_snapshot
    OR NEW.unit_price_snapshot_minor IS DISTINCT FROM OLD.unit_price_snapshot_minor
    OR NEW.quantity IS DISTINCT FROM OLD.quantity
    OR NEW.line_total_minor IS DISTINCT FROM OLD.line_total_minor
  THEN
    RAISE EXCEPTION 'Order item snapshot columns are immutable'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER order_items_snapshot_immutable
BEFORE UPDATE ON public.order_items
FOR EACH ROW
EXECUTE FUNCTION public.prevent_order_item_snapshot_update();

CREATE FUNCTION public.prevent_audit_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'Audit logs are append-only'
    USING ERRCODE = 'check_violation';
END;
$$;

CREATE TRIGGER audit_logs_append_only
BEFORE UPDATE OR DELETE ON public.audit_logs
FOR EACH ROW
EXECUTE FUNCTION public.prevent_audit_log_mutation();

DO $$
DECLARE
  table_name text;
BEGIN
  FOR table_name IN
    SELECT t.tablename
    FROM pg_catalog.pg_tables AS t
    WHERE t.schemaname = 'public'
  LOOP
    EXECUTE pg_catalog.format(
      'CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',
      table_name
    );
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.is_valid_order_transition(
  public.order_status, public.order_status
) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.assign_restaurant_order_number() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_order_update_invariants() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.prevent_order_item_snapshot_update() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.prevent_audit_log_mutation() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
