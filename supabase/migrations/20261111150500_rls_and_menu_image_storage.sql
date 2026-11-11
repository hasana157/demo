CREATE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT profile.role
  FROM public.profiles AS profile
  WHERE profile.user_id = auth.uid()
    AND profile.active
  LIMIT 1;
$$;

CREATE FUNCTION public.current_restaurant_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT profile.restaurant_id
  FROM public.profiles AS profile
  WHERE profile.user_id = auth.uid()
    AND profile.active
  LIMIT 1;
$$;

CREATE FUNCTION public.is_active_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles AS profile
    WHERE profile.user_id = auth.uid()
      AND profile.active
  );
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.current_restaurant_id() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_active_staff() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.current_restaurant_id() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_active_staff() TO authenticated, service_role;
GRANT USAGE ON TYPE public.user_role TO authenticated, service_role;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;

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
      'ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',
      table_name
    );
    EXECUTE pg_catalog.format(
      'ALTER TABLE public.%I FORCE ROW LEVEL SECURITY',
      table_name
    );
  END LOOP;
END;
$$;

GRANT SELECT ON public.restaurants, public.profiles, public.tables,
  public.categories, public.menu_items, public.orders, public.order_items,
  public.payments, public.audit_logs TO authenticated;
GRANT INSERT, UPDATE ON public.restaurants, public.tables,
  public.categories, public.menu_items TO authenticated;

CREATE POLICY restaurants_staff_select
ON public.restaurants
FOR SELECT
TO authenticated
USING (
  public.is_active_staff()
  AND id = public.current_restaurant_id()
);

CREATE POLICY restaurants_staff_insert
ON public.restaurants
FOR INSERT
TO authenticated
WITH CHECK (
  public.is_active_staff()
  AND public.current_user_role() IN ('owner', 'manager')
);

CREATE POLICY restaurants_staff_update
ON public.restaurants
FOR UPDATE
TO authenticated
USING (
  public.is_active_staff()
  AND public.current_user_role() IN ('owner', 'manager')
  AND id = public.current_restaurant_id()
)
WITH CHECK (id = public.current_restaurant_id());

CREATE POLICY profiles_self_select
ON public.profiles
FOR SELECT
TO authenticated
USING (
  public.is_active_staff()
  AND user_id = auth.uid()
);

CREATE POLICY profiles_manager_select
ON public.profiles
FOR SELECT
TO authenticated
USING (
  public.is_active_staff()
  AND public.current_user_role() IN ('owner', 'manager')
  AND restaurant_id = public.current_restaurant_id()
);

CREATE POLICY tables_staff_select
ON public.tables
FOR SELECT
TO authenticated
USING (
  public.is_active_staff()
  AND restaurant_id = public.current_restaurant_id()
);

CREATE POLICY tables_manager_write
ON public.tables
FOR INSERT
TO authenticated
WITH CHECK (
  public.is_active_staff()
  AND public.current_user_role() IN ('owner', 'manager')
  AND restaurant_id = public.current_restaurant_id()
);

CREATE POLICY tables_manager_update
ON public.tables
FOR UPDATE
TO authenticated
USING (
  public.is_active_staff()
  AND public.current_user_role() IN ('owner', 'manager')
  AND restaurant_id = public.current_restaurant_id()
)
WITH CHECK (restaurant_id = public.current_restaurant_id());

CREATE POLICY categories_staff_select
ON public.categories
FOR SELECT
TO authenticated
USING (
  public.is_active_staff()
  AND restaurant_id = public.current_restaurant_id()
);

CREATE POLICY categories_manager_write
ON public.categories
FOR INSERT
TO authenticated
WITH CHECK (
  public.is_active_staff()
  AND public.current_user_role() IN ('owner', 'manager')
  AND restaurant_id = public.current_restaurant_id()
);

CREATE POLICY categories_manager_update
ON public.categories
FOR UPDATE
TO authenticated
USING (
  public.is_active_staff()
  AND public.current_user_role() IN ('owner', 'manager')
  AND restaurant_id = public.current_restaurant_id()
)
WITH CHECK (restaurant_id = public.current_restaurant_id());

CREATE POLICY menu_items_staff_select
ON public.menu_items
FOR SELECT
TO authenticated
USING (
  public.is_active_staff()
  AND restaurant_id = public.current_restaurant_id()
);

CREATE POLICY menu_items_manager_write
ON public.menu_items
FOR INSERT
TO authenticated
WITH CHECK (
  public.is_active_staff()
  AND public.current_user_role() IN ('owner', 'manager')
  AND restaurant_id = public.current_restaurant_id()
);

CREATE POLICY menu_items_manager_update
ON public.menu_items
FOR UPDATE
TO authenticated
USING (
  public.is_active_staff()
  AND public.current_user_role() IN ('owner', 'manager')
  AND restaurant_id = public.current_restaurant_id()
)
WITH CHECK (restaurant_id = public.current_restaurant_id());

CREATE POLICY orders_staff_select
ON public.orders
FOR SELECT
TO authenticated
USING (
  public.is_active_staff()
  AND restaurant_id = public.current_restaurant_id()
  AND (
    public.current_user_role() IN ('owner', 'manager', 'waiter')
    OR (
      public.current_user_role() = 'kitchen'
      AND order_status IN ('confirmed', 'accepted', 'preparing', 'ready')
    )
  )
);

CREATE POLICY order_items_staff_select
ON public.order_items
FOR SELECT
TO authenticated
USING (
  public.is_active_staff()
  AND restaurant_id = public.current_restaurant_id()
  AND EXISTS (
    SELECT 1
    FROM public.orders AS parent_order
    WHERE parent_order.id = order_items.order_id
      AND parent_order.restaurant_id = order_items.restaurant_id
  )
);

CREATE POLICY payments_manager_select
ON public.payments
FOR SELECT
TO authenticated
USING (
  public.is_active_staff()
  AND public.current_user_role() IN ('owner', 'manager')
  AND restaurant_id = public.current_restaurant_id()
);

CREATE POLICY audit_logs_manager_select
ON public.audit_logs
FOR SELECT
TO authenticated
USING (
  public.is_active_staff()
  AND public.current_user_role() IN ('owner', 'manager')
  AND restaurant_id = public.current_restaurant_id()
);

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'menu-images',
  'menu-images',
  true,
  2097152,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY menu_images_public_read
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'menu-images');

CREATE POLICY menu_images_staff_upload
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'menu-images'
  AND public.is_active_staff()
  AND public.current_user_role() IN ('owner', 'manager')
  AND (storage.foldername(name))[1] = public.current_restaurant_id()::text
);

CREATE POLICY menu_images_staff_update
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'menu-images'
  AND public.is_active_staff()
  AND public.current_user_role() IN ('owner', 'manager')
  AND (storage.foldername(name))[1] = public.current_restaurant_id()::text
)
WITH CHECK (
  bucket_id = 'menu-images'
  AND public.is_active_staff()
  AND public.current_user_role() IN ('owner', 'manager')
  AND (storage.foldername(name))[1] = public.current_restaurant_id()::text
);

CREATE POLICY menu_images_staff_delete
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'menu-images'
  AND public.is_active_staff()
  AND public.current_user_role() IN ('owner', 'manager')
  AND (storage.foldername(name))[1] = public.current_restaurant_id()::text
);
