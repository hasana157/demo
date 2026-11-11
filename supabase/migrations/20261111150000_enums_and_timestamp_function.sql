CREATE TYPE public.user_role AS ENUM ('owner', 'manager', 'waiter', 'kitchen');
CREATE TYPE public.order_status AS ENUM (
  'pending_verification',
  'confirmed',
  'accepted',
  'preparing',
  'ready',
  'delivered',
  'completed',
  'cancelled',
  'rejected'
);
CREATE TYPE public.payment_status AS ENUM (
  'unpaid',
  'partially_paid',
  'paid',
  'refunded',
  'failed'
);
CREATE TYPE public.table_session_status AS ENUM ('active', 'closed', 'expired');
CREATE TYPE public.payment_method AS ENUM ('cash', 'card', 'online', 'other');

CREATE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$$;
