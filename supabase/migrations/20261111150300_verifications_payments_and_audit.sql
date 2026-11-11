CREATE TABLE public.order_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE RESTRICT,
  order_id uuid NOT NULL UNIQUE,
  otp_hash text NOT NULL CHECK (char_length(otp_hash) BETWEEN 1 AND 256),
  expires_at timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  max_attempts integer NOT NULL DEFAULT 5 CHECK (max_attempts BETWEEN 1 AND 20),
  resend_count integer NOT NULL DEFAULT 0 CHECK (resend_count >= 0),
  verified_at timestamptz,
  verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (order_id, restaurant_id)
    REFERENCES public.orders (id, restaurant_id) ON DELETE RESTRICT
);

CREATE INDEX order_verifications_restaurant_id_idx
  ON public.order_verifications (restaurant_id);
CREATE INDEX order_verifications_expires_at_idx
  ON public.order_verifications (expires_at);

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL,
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE RESTRICT,
  amount_minor bigint NOT NULL CHECK (amount_minor > 0),
  method public.payment_method NOT NULL,
  status public.payment_status NOT NULL DEFAULT 'unpaid',
  reference text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (order_id, restaurant_id)
    REFERENCES public.orders (id, restaurant_id) ON DELETE RESTRICT
);

CREATE UNIQUE INDEX payments_restaurant_reference_unique_idx
  ON public.payments (restaurant_id, reference)
  WHERE reference IS NOT NULL;
CREATE INDEX payments_restaurant_id_idx ON public.payments (restaurant_id);
CREATE INDEX payments_order_id_idx ON public.payments (order_id);
CREATE INDEX payments_status_idx ON public.payments (status);

CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE RESTRICT,
  actor_id uuid REFERENCES auth.users(id) ON DELETE RESTRICT,
  action text NOT NULL CHECK (char_length(btrim(action)) BETWEEN 1 AND 120),
  entity_type text NOT NULL CHECK (char_length(btrim(entity_type)) BETWEEN 1 AND 120),
  entity_id uuid NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX audit_logs_restaurant_id_idx ON public.audit_logs (restaurant_id);
CREATE INDEX audit_logs_actor_id_idx ON public.audit_logs (actor_id);
CREATE INDEX audit_logs_entity_idx
  ON public.audit_logs (restaurant_id, entity_type, entity_id);
CREATE INDEX audit_logs_created_at_idx
  ON public.audit_logs (restaurant_id, created_at DESC);
