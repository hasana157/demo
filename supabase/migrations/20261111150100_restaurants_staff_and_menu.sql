CREATE TABLE public.restaurants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 160),
  timezone text NOT NULL CHECK (char_length(timezone) BETWEEN 1 AND 80),
  currency text NOT NULL DEFAULT 'PKR' CHECK (currency ~ '^[A-Z]{3}$'),
  configuration jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(configuration) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE RESTRICT,
  full_name text NOT NULL CHECK (char_length(btrim(full_name)) BETWEEN 1 AND 160),
  role public.user_role NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX profiles_restaurant_id_idx ON public.profiles (restaurant_id);
CREATE INDEX profiles_restaurant_role_active_idx
  ON public.profiles (restaurant_id, role, active);

CREATE TABLE public.tables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE RESTRICT,
  label text NOT NULL CHECK (char_length(btrim(label)) BETWEEN 1 AND 80),
  public_token_hash text NOT NULL UNIQUE
    CHECK (public_token_hash ~ '^[0-9a-f]{64}$'),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, label),
  UNIQUE (id, restaurant_id)
);

CREATE INDEX tables_restaurant_id_idx ON public.tables (restaurant_id);

CREATE TABLE public.table_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_id uuid NOT NULL,
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE RESTRICT,
  status public.table_session_status NOT NULL DEFAULT 'active',
  started_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  closed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (table_id, restaurant_id)
    REFERENCES public.tables (id, restaurant_id) ON DELETE RESTRICT,
  CHECK (expires_at > started_at),
  CHECK ((status = 'closed') = (closed_at IS NOT NULL)),
  UNIQUE (id, restaurant_id)
);

CREATE INDEX table_sessions_restaurant_id_idx
  ON public.table_sessions (restaurant_id);
CREATE INDEX table_sessions_table_id_idx ON public.table_sessions (table_id);
CREATE INDEX table_sessions_status_expires_at_idx
  ON public.table_sessions (status, expires_at);

CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  sort_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, name),
  UNIQUE (id, restaurant_id)
);

CREATE INDEX categories_restaurant_id_idx ON public.categories (restaurant_id);

CREATE TABLE public.menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE RESTRICT,
  category_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 160),
  description text CHECK (description IS NULL OR char_length(description) <= 2000),
  price_minor bigint NOT NULL CHECK (price_minor >= 0),
  available boolean NOT NULL DEFAULT true,
  active boolean NOT NULL DEFAULT true,
  image_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (category_id, restaurant_id)
    REFERENCES public.categories (id, restaurant_id) ON DELETE RESTRICT,
  UNIQUE (id, restaurant_id)
);

CREATE INDEX menu_items_restaurant_id_idx ON public.menu_items (restaurant_id);
CREATE INDEX menu_items_category_id_idx ON public.menu_items (category_id);
CREATE INDEX menu_items_restaurant_active_available_idx
  ON public.menu_items (restaurant_id, active, available);
