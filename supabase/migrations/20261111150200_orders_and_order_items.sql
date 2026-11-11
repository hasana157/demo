CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE RESTRICT,
  table_session_id uuid NOT NULL,
  order_number bigint NOT NULL CHECK (order_number > 0),
  order_status public.order_status NOT NULL DEFAULT 'pending_verification',
  payment_status public.payment_status NOT NULL DEFAULT 'unpaid',
  subtotal_minor bigint NOT NULL DEFAULT 0 CHECK (subtotal_minor >= 0),
  tax_minor bigint NOT NULL DEFAULT 0 CHECK (tax_minor >= 0),
  service_minor bigint NOT NULL DEFAULT 0 CHECK (service_minor >= 0),
  discount_minor bigint NOT NULL DEFAULT 0 CHECK (discount_minor >= 0),
  total_minor bigint NOT NULL DEFAULT 0 CHECK (total_minor >= 0),
  idempotency_key text NOT NULL
    CHECK (char_length(idempotency_key) BETWEEN 1 AND 255),
  notes text CHECK (notes IS NULL OR char_length(notes) <= 1000),
  version integer NOT NULL DEFAULT 0 CHECK (version >= 0),
  verified_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (table_session_id, restaurant_id)
    REFERENCES public.table_sessions (id, restaurant_id) ON DELETE RESTRICT,
  UNIQUE (restaurant_id, order_number),
  UNIQUE (table_session_id, idempotency_key),
  UNIQUE (id, restaurant_id),
  CHECK (total_minor = subtotal_minor + tax_minor + service_minor - discount_minor)
);

CREATE INDEX orders_restaurant_id_idx ON public.orders (restaurant_id);
CREATE INDEX orders_table_session_id_idx ON public.orders (table_session_id);
CREATE INDEX orders_restaurant_status_created_at_idx
  ON public.orders (restaurant_id, order_status, created_at DESC);
CREATE INDEX orders_restaurant_payment_status_idx
  ON public.orders (restaurant_id, payment_status);

CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE RESTRICT,
  order_id uuid NOT NULL,
  menu_item_id uuid NOT NULL,
  name_snapshot text NOT NULL CHECK (char_length(btrim(name_snapshot)) BETWEEN 1 AND 160),
  unit_price_snapshot_minor bigint NOT NULL CHECK (unit_price_snapshot_minor >= 0),
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 50),
  line_total_minor bigint NOT NULL CHECK (
    line_total_minor = unit_price_snapshot_minor * quantity
  ),
  note text CHECK (note IS NULL OR char_length(note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (order_id, restaurant_id)
    REFERENCES public.orders (id, restaurant_id) ON DELETE RESTRICT,
  FOREIGN KEY (menu_item_id, restaurant_id)
    REFERENCES public.menu_items (id, restaurant_id) ON DELETE RESTRICT
);

CREATE INDEX order_items_restaurant_id_idx ON public.order_items (restaurant_id);
CREATE INDEX order_items_order_id_idx ON public.order_items (order_id);
CREATE INDEX order_items_menu_item_id_idx ON public.order_items (menu_item_id);
