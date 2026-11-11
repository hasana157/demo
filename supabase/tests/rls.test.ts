import { Client } from "pg";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { z } from "zod";

const testEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  SUPABASE_DB_URL: z.string().url(),
  APP_ENV: z.literal("development"),
});

const env = testEnvSchema.parse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_DB_URL: process.env.SUPABASE_DB_URL,
  APP_ENV: process.env.APP_ENV,
});

const restaurantId = "10000000-0000-4000-8000-000000000001";
const secondRestaurantId = "11000000-0000-4000-8000-000000000001";
const secondCategoryId = "21000000-0000-4000-8000-000000000001";
const sessionId = "50000000-0000-4000-8000-000000000001";
const menuItemId = "40000000-0000-4000-8000-000000000001";
const itemId = "52000000-0000-4000-8000-000000000001";
const visibleItemId = "52000000-0000-4000-8000-000000000002";
const pendingVerificationId = "53000000-0000-4000-8000-000000000001";
const verifiedChallengeId = "53000000-0000-4000-8000-000000000002";
const paymentId = "54000000-0000-4000-8000-000000000001";
const testMenuItemId = "41000000-0000-4000-8000-000000000001";
const testTableId = "31000000-0000-4000-8000-000000000001";
const secondManagerEmail = "rls-second-manager@tikkamehal.test";
const secondManagerPassword = "Rls-Only-Local-2026!";

const orderStatuses = [
  "pending_verification",
  "confirmed",
  "accepted",
  "preparing",
  "ready",
  "delivered",
  "completed",
  "cancelled",
  "rejected",
] as const;

const orderIds = new Map(
  orderStatuses.map((status, index) => [
    status,
    `51000000-0000-4000-8000-${(index + 1).toString().padStart(12, "0")}`,
  ]),
);
const verifiedPendingOrderId = "51000000-0000-4000-8000-000000000010";
const fixtureOrderIds = [...orderIds.values(), verifiedPendingOrderId];
const protectedTables = [
  "orders",
  "order_items",
  "payments",
  "order_verifications",
] as const;
const publicTables = [
  "restaurants",
  "profiles",
  "tables",
  "table_sessions",
  "categories",
  "menu_items",
  "orders",
  "order_items",
  "order_verifications",
  "payments",
  "audit_logs",
] as const;
const staff = [
  {
    email: "owner@tikkamehal.test",
    password: "Dev-Only-Owner-2026!",
  },
  {
    email: "manager@tikkamehal.test",
    password: "Dev-Only-Manager-2026!",
  },
  {
    email: "waiter@tikkamehal.test",
    password: "Dev-Only-Waiter-2026!",
  },
  {
    email: "kitchen@tikkamehal.test",
    password: "Dev-Only-Kitchen-2026!",
  },
  {
    email: "inactive@tikkamehal.test",
    password: "Dev-Only-Inactive-2026!",
  },
] as const;

type StaffEmail = (typeof staff)[number]["email"];
type ClientName = StaffEmail | "second-manager";

const clients: Partial<Record<ClientName, SupabaseClient>> = {};
const anon = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  },
);
const service = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  },
);
const database = new Client({ connectionString: env.SUPABASE_DB_URL });

function requireNoError(
  error: { message: string } | null,
  context: string,
): void {
  if (error) throw new Error(`${context}: ${error.message}`);
}

async function createOrGetSecondManager() {
  const { data: listed, error: listError } = await service.auth.admin.listUsers(
    { page: 1, perPage: 1000 },
  );
  requireNoError(
    listError,
    "Could not list users for cross-restaurant fixture",
  );

  const existing = listed.users.find(
    (user) => user.email === secondManagerEmail,
  );
  if (existing) return existing.id;

  const { data, error } = await service.auth.admin.createUser({
    email: secondManagerEmail,
    password: secondManagerPassword,
    email_confirm: true,
    user_metadata: { seededForRlsTest: true },
  });
  requireNoError(error, "Could not create cross-restaurant test user");
  if (!data.user) throw new Error("Supabase did not return the test user.");
  return data.user.id;
}

async function signIn(
  email: string,
  password: string,
): Promise<SupabaseClient> {
  const client = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    },
  );
  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  });
  requireNoError(error, `Could not authenticate ${email}`);
  if (!data.user) throw new Error(`Supabase did not authenticate ${email}.`);
  return client;
}

async function deleteFixture(table: string, column: string, value: string) {
  const { error } = await service.from(table).delete().eq(column, value);
  requireNoError(error, `Could not clear ${table} fixture`);
}

function getOrderId(status: (typeof orderStatuses)[number]): string {
  const id = orderIds.get(status);
  if (!id) throw new Error(`Missing fixture order for ${status}.`);
  return id;
}

async function attemptProtectedInsert(
  client: SupabaseClient,
  table: (typeof protectedTables)[number],
) {
  const id = crypto.randomUUID();
  const orderId = getOrderId("pending_verification");

  if (table === "orders") {
    const { error } = await client.from("orders").insert({
      id,
      restaurant_id: restaurantId,
      table_session_id: sessionId,
      order_number: 1,
      order_status: "pending_verification",
      payment_status: "unpaid",
      subtotal_minor: 1000,
      tax_minor: 0,
      service_minor: 0,
      discount_minor: 0,
      total_minor: 1000,
      idempotency_key: `unauthorized-${id}`,
    });
    return error;
  }

  if (table === "order_items") {
    const { error } = await client.from("order_items").insert({
      id,
      restaurant_id: restaurantId,
      order_id: orderId,
      menu_item_id: menuItemId,
      name_snapshot: "Unauthorized",
      unit_price_snapshot_minor: 1000,
      quantity: 1,
      line_total_minor: 1000,
    });
    return error;
  }

  if (table === "payments") {
    const { error } = await client.from("payments").insert({
      id,
      restaurant_id: restaurantId,
      order_id: orderId,
      amount_minor: 1000,
      method: "cash",
    });
    return error;
  }

  const { error } = await client.from("order_verifications").insert({
    id,
    restaurant_id: restaurantId,
    order_id: orderId,
    otp_hash: "unauthorized",
    expires_at: new Date(Date.now() + 60_000).toISOString(),
  });
  return error;
}

async function setupFixtures() {
  const { data: primary, error: primaryError } = await service
    .from("restaurants")
    .select("id")
    .eq("id", restaurantId)
    .maybeSingle();
  requireNoError(primaryError, "Could not check the development restaurant");
  if (!primary) {
    throw new Error("Run npm run db:seed before npm run test:rls.");
  }

  const { error: restaurantError } = await service.from("restaurants").upsert(
    {
      id: secondRestaurantId,
      name: "RLS Isolation Test Restaurant",
      timezone: "Asia/Karachi",
      currency: "PKR",
      configuration: {},
    },
    { onConflict: "id" },
  );
  requireNoError(restaurantError, "Could not create the second restaurant");

  const { error: categoryError } = await service.from("categories").upsert(
    {
      id: secondCategoryId,
      restaurant_id: secondRestaurantId,
      name: "Isolation Test",
      sort_order: 0,
      active: true,
    },
    { onConflict: "id" },
  );
  requireNoError(categoryError, "Could not create the second category");

  const secondManagerId = await createOrGetSecondManager();
  const { error: profileError } = await service.from("profiles").upsert(
    {
      user_id: secondManagerId,
      restaurant_id: secondRestaurantId,
      full_name: "RLS Test Manager",
      role: "manager",
      active: true,
    },
    { onConflict: "user_id" },
  );
  requireNoError(profileError, "Could not create the second manager profile");

  for (const user of staff) {
    clients[user.email] = await signIn(user.email, user.password);
  }
  clients["second-manager"] = await signIn(
    secondManagerEmail,
    secondManagerPassword,
  );

  await deleteFixture("order_items", "id", itemId);
  await deleteFixture("order_items", "id", visibleItemId);
  await deleteFixture("payments", "id", paymentId);
  await deleteFixture("order_verifications", "id", pendingVerificationId);
  await deleteFixture("order_verifications", "id", verifiedChallengeId);
  for (const orderId of fixtureOrderIds) {
    await deleteFixture("orders", "id", orderId);
  }
  await deleteFixture("table_sessions", "id", sessionId);
  await deleteFixture("menu_items", "id", testMenuItemId);
  await deleteFixture("tables", "id", testTableId);

  const now = new Date();
  const { error: sessionError } = await service.from("table_sessions").insert({
    id: sessionId,
    restaurant_id: restaurantId,
    table_id: "30000000-0000-4000-8000-000000000001",
    status: "active",
    started_at: now.toISOString(),
    expires_at: new Date(now.getTime() + 60 * 60 * 1000).toISOString(),
  });
  requireNoError(sessionError, "Could not create the test table session");

  const orderRows = orderStatuses.map((status) => ({
    id: orderIds.get(status),
    restaurant_id: restaurantId,
    table_session_id: sessionId,
    order_number: 1,
    order_status: status,
    payment_status: "unpaid",
    subtotal_minor: 1000,
    tax_minor: 0,
    service_minor: 0,
    discount_minor: 0,
    total_minor: 1000,
    idempotency_key: `rls-${status}`,
    notes: null,
  }));
  orderRows.push({
    id: verifiedPendingOrderId,
    restaurant_id: restaurantId,
    table_session_id: sessionId,
    order_number: 1,
    order_status: "pending_verification",
    payment_status: "unpaid",
    subtotal_minor: 1000,
    tax_minor: 0,
    service_minor: 0,
    discount_minor: 0,
    total_minor: 1000,
    idempotency_key: "rls-verified-pending",
    notes: null,
  });
  const { error: ordersError } = await service.from("orders").insert(orderRows);
  requireNoError(ordersError, "Could not create order fixtures");

  const nowIso = now.toISOString();
  const expiresAt = new Date(now.getTime() + 60 * 60 * 1000).toISOString();
  const { error: verificationError } = await service
    .from("order_verifications")
    .insert([
      {
        id: pendingVerificationId,
        restaurant_id: restaurantId,
        order_id: orderIds.get("pending_verification"),
        otp_hash: "test-only-unverified-hash",
        expires_at: expiresAt,
        verified_at: null,
      },
      {
        id: verifiedChallengeId,
        restaurant_id: restaurantId,
        order_id: verifiedPendingOrderId,
        otp_hash: "test-only-verified-hash",
        expires_at: expiresAt,
        verified_at: nowIso,
      },
    ]);
  requireNoError(verificationError, "Could not create verification fixtures");

  const { error: itemError } = await service.from("order_items").insert({
    id: itemId,
    restaurant_id: restaurantId,
    order_id: orderIds.get("pending_verification"),
    menu_item_id: menuItemId,
    name_snapshot: "Test snapshot",
    unit_price_snapshot_minor: 1000,
    quantity: 1,
    line_total_minor: 1000,
    note: null,
  });
  requireNoError(itemError, "Could not create order item fixture");

  const { error: visibleItemError } = await service.from("order_items").insert({
    id: visibleItemId,
    restaurant_id: restaurantId,
    order_id: getOrderId("confirmed"),
    menu_item_id: menuItemId,
    name_snapshot: "Visible test snapshot",
    unit_price_snapshot_minor: 1000,
    quantity: 1,
    line_total_minor: 1000,
    note: null,
  });
  requireNoError(
    visibleItemError,
    "Could not create visible order item fixture",
  );

  const { error: paymentError } = await service.from("payments").insert({
    id: paymentId,
    restaurant_id: restaurantId,
    order_id: orderIds.get("pending_verification"),
    amount_minor: 1000,
    method: "cash",
    status: "paid",
    reference: "rls-test-payment-reference",
  });
  requireNoError(paymentError, "Could not create payment fixture");
}

describe("Supabase RLS and database invariants", () => {
  beforeAll(async () => {
    await database.connect();
    await setupFixtures();
  });

  afterAll(async () => {
    await database.end();
  });

  test("every public table has RLS enabled and forced", async () => {
    const result = await database.query<{
      table_name: string;
      row_security: boolean;
      force_row_security: boolean;
    }>(
      `SELECT c.relname AS table_name,
              c.relrowsecurity AS row_security,
              c.relforcerowsecurity AS force_row_security
         FROM pg_catalog.pg_class AS c
         JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relkind IN ('r', 'p')
        ORDER BY c.relname`,
    );

    expect(result.rows.length).toBeGreaterThan(0);
    for (const row of result.rows) {
      expect(row.row_security, `${row.table_name} must enable RLS`).toBe(true);
      expect(row.force_row_security, `${row.table_name} must force RLS`).toBe(
        true,
      );
    }
  });

  test("anonymous clients cannot select or insert into any public table", async () => {
    for (const table of publicTables) {
      const { error: selectError } = await anon
        .from(table)
        .select("*")
        .limit(1);
      expect(
        selectError,
        `anon SELECT on ${table} must be denied`,
      ).not.toBeNull();

      const { error: insertError } = await anon.from(table).insert({});
      expect(
        insertError,
        `anon INSERT on ${table} must be denied`,
      ).not.toBeNull();
    }
  });

  test("inactive staff sees no rows from any public table", async () => {
    const inactive = clients["inactive@tikkamehal.test"];
    if (!inactive)
      throw new Error("Inactive staff client was not initialized.");

    for (const table of publicTables) {
      const { data, error } = await inactive.from(table).select("*").limit(10);
      expect(
        error !== null || (data !== null && data.length === 0),
        `inactive staff must see no ${table} rows`,
      ).toBe(true);
    }
  });

  test("kitchen sees only operational orders and no financial or verification data", async () => {
    const kitchen = clients["kitchen@tikkamehal.test"];
    if (!kitchen) throw new Error("Kitchen client was not initialized.");

    const { data: orders, error: ordersError } = await kitchen
      .from("orders")
      .select("order_status")
      .eq("restaurant_id", restaurantId)
      .in("id", [...orderIds.values()]);
    requireNoError(ordersError, "Kitchen could not query visible orders");
    expect(new Set((orders ?? []).map((order) => order.order_status))).toEqual(
      new Set(["confirmed", "accepted", "preparing", "ready"]),
    );

    for (const table of ["payments", "audit_logs", "order_verifications"]) {
      const { data, error } = await kitchen
        .from(table)
        .select("*")
        .eq("restaurant_id", restaurantId);
      expect(
        error !== null || (data !== null && data.length === 0),
        `kitchen must not read ${table}`,
      ).toBe(true);
    }

    const { data: visibleItems, error: itemError } = await kitchen
      .from("order_items")
      .select("id")
      .eq("id", itemId);
    requireNoError(itemError, "Kitchen could not query order items");
    expect(visibleItems).toEqual([]);

    const { data: confirmedItems, error: confirmedItemError } = await kitchen
      .from("order_items")
      .select("id")
      .eq("id", visibleItemId);
    requireNoError(confirmedItemError, "Kitchen could not query visible items");
    expect(confirmedItems).toHaveLength(1);
  });

  test("order verification records are inaccessible to every client role", async () => {
    for (const user of staff.slice(0, 4)) {
      const client = clients[user.email];
      if (!client) throw new Error(`${user.email} client was not initialized.`);

      const { error } = await client
        .from("order_verifications")
        .select("*")
        .eq("restaurant_id", restaurantId);
      expect(
        error,
        `${user.email} must not access verifications`,
      ).not.toBeNull();
    }
  });

  test("waiter cannot read payments, audit logs, or other staff profiles", async () => {
    const waiter = clients["waiter@tikkamehal.test"];
    if (!waiter) throw new Error("Waiter client was not initialized.");

    for (const table of ["payments", "audit_logs"]) {
      const { data, error } = await waiter
        .from(table)
        .select("*")
        .eq("restaurant_id", restaurantId);
      expect(
        error !== null || (data !== null && data.length === 0),
        `waiter must not read ${table}`,
      ).toBe(true);
    }

    const { data: profiles, error: profilesError } = await waiter
      .from("profiles")
      .select("user_id")
      .eq("restaurant_id", restaurantId);
    requireNoError(profilesError, "Waiter could not query own profile");
    expect(profiles).toHaveLength(1);
    const { data: authData, error: authError } = await waiter.auth.getUser();
    requireNoError(authError, "Could not verify the authenticated waiter");
    expect(profiles?.[0]?.user_id).toBe(authData.user?.id);

    const { error: profileUpdateError } = await waiter
      .from("profiles")
      .update({ role: "owner" })
      .eq("restaurant_id", restaurantId);
    expect(profileUpdateError).not.toBeNull();

    const { data: menuUpdate, error: menuUpdateError } = await waiter
      .from("menu_items")
      .update({ price_minor: 1 })
      .eq("id", menuItemId)
      .select("id");
    requireNoError(
      menuUpdateError,
      "Waiter menu update request failed unexpectedly",
    );
    expect(menuUpdate).toEqual([]);
  });

  test("kitchen cannot change any menu item field", async () => {
    const kitchen = clients["kitchen@tikkamehal.test"];
    if (!kitchen) throw new Error("Kitchen client was not initialized.");

    const { data, error } = await kitchen
      .from("menu_items")
      .update({
        name: "Unauthorized name",
        description: "Unauthorized description",
        price_minor: 1,
        available: false,
        active: false,
        category_id: "20000000-0000-4000-8000-000000000001",
        image_path: "unauthorized.webp",
      })
      .eq("id", menuItemId)
      .select("id");
    requireNoError(error, "Kitchen menu update request failed unexpectedly");
    expect(data).toEqual([]);

    const { data: unchanged, error: readError } = await service
      .from("menu_items")
      .select(
        "name,description,price_minor,available,active,category_id,image_path",
      )
      .eq("id", menuItemId)
      .single();
    requireNoError(readError, "Could not verify menu item integrity");
    expect(unchanged).toMatchObject({
      name: "Chicken Tikka",
      price_minor: 55000,
      available: true,
      active: true,
    });
  });

  test("manager can create and update menu items and tables but cannot delete them", async () => {
    const manager = clients["manager@tikkamehal.test"];
    if (!manager) throw new Error("Manager client was not initialized.");

    const { error: menuInsertError } = await manager.from("menu_items").insert({
      id: testMenuItemId,
      restaurant_id: restaurantId,
      category_id: "20000000-0000-4000-8000-000000000001",
      name: "RLS Test Item",
      description: null,
      price_minor: 1200,
      available: true,
      active: true,
      image_path: null,
    });
    requireNoError(menuInsertError, "Manager could not insert a menu item");

    const { data: menuUpdate, error: menuUpdateError } = await manager
      .from("menu_items")
      .update({ price_minor: 1300 })
      .eq("id", testMenuItemId)
      .select("price_minor");
    requireNoError(menuUpdateError, "Manager could not update a menu item");
    expect(menuUpdate?.[0]?.price_minor).toBe(1300);

    const { error: menuDeleteError } = await manager
      .from("menu_items")
      .delete()
      .eq("id", testMenuItemId);
    expect(menuDeleteError).not.toBeNull();

    const { error: tableInsertError } = await manager.from("tables").insert({
      id: testTableId,
      restaurant_id: restaurantId,
      label: "RLS-Test-Table",
      public_token_hash: "a".repeat(64),
      active: true,
    });
    requireNoError(tableInsertError, "Manager could not insert a table");

    const { data: tableUpdate, error: tableUpdateError } = await manager
      .from("tables")
      .update({ active: false })
      .eq("id", testTableId)
      .select("active");
    requireNoError(tableUpdateError, "Manager could not update a table");
    expect(tableUpdate?.[0]?.active).toBe(false);

    const { error: tableDeleteError } = await manager
      .from("tables")
      .delete()
      .eq("id", testTableId);
    expect(tableDeleteError).not.toBeNull();
  });

  test("cross-restaurant staff cannot read primary restaurant data", async () => {
    const otherManager = clients["second-manager"];
    if (!otherManager)
      throw new Error("Second-restaurant client was not initialized.");

    const checks = [
      otherManager.from("restaurants").select("id").eq("id", restaurantId),
      otherManager
        .from("categories")
        .select("id")
        .eq("restaurant_id", restaurantId),
      otherManager
        .from("menu_items")
        .select("id")
        .eq("restaurant_id", restaurantId),
      otherManager
        .from("orders")
        .select("id")
        .eq("restaurant_id", restaurantId),
      otherManager
        .from("profiles")
        .select("user_id")
        .eq("restaurant_id", restaurantId),
    ];

    for (const check of checks) {
      const { data, error } = await check;
      requireNoError(error, "Cross-restaurant read failed unexpectedly");
      expect(data).toEqual([]);
    }
  });

  test("manager and owner can read payments, audit logs, and same-restaurant profiles", async () => {
    const auditId = crypto.randomUUID();
    const { error: auditInsertError } = await service
      .from("audit_logs")
      .insert({
        id: auditId,
        restaurant_id: restaurantId,
        action: "manager_visibility_test",
        entity_type: "order",
        entity_id: getOrderId("pending_verification"),
        metadata: {},
      });
    requireNoError(
      auditInsertError,
      "Could not create visibility audit fixture",
    );

    for (const role of [
      "owner@tikkamehal.test",
      "manager@tikkamehal.test",
    ] as const) {
      const client = clients[role];
      if (!client) throw new Error(`${role} client was not initialized.`);

      for (const table of ["payments", "audit_logs", "profiles"]) {
        const { data, error } = await client
          .from(table)
          .select("*")
          .eq("restaurant_id", restaurantId);
        requireNoError(error, `${role} could not read ${table}`);
        expect(data?.length).toBeGreaterThan(0);
      }
    }
  });

  test("no authenticated role can directly write protected tables", async () => {
    const orderId = getOrderId("pending_verification");

    for (const user of staff.slice(0, 4)) {
      const client = clients[user.email];
      if (!client) throw new Error(`${user.email} client was not initialized.`);

      for (const table of protectedTables) {
        const insertError = await attemptProtectedInsert(client, table);
        expect(insertError, `${user.email} INSERT ${table}`).not.toBeNull();

        const { error: updateError } = await client
          .from(table)
          .update({ id: crypto.randomUUID() })
          .eq("id", table === "order_items" ? itemId : orderId);
        expect(updateError, `${user.email} UPDATE ${table}`).not.toBeNull();

        const { error: deleteError } = await client
          .from(table)
          .delete()
          .eq("id", table === "order_items" ? itemId : orderId);
        expect(deleteError, `${user.email} DELETE ${table}`).not.toBeNull();
      }
    }
  });

  test("verification gates confirmation, valid transitions succeed, and version increments", async () => {
    const pendingId = orderIds.get("pending_verification");
    const { error: unverifiedError } = await service
      .from("orders")
      .update({ order_status: "confirmed" })
      .eq("id", pendingId);
    expect(unverifiedError).not.toBeNull();

    const { data, error } = await service
      .from("orders")
      .update({ order_status: "confirmed" })
      .eq("id", verifiedPendingOrderId)
      .select("order_status,version")
      .single();
    requireNoError(error, "Verified order could not be confirmed");
    expect(data).toMatchObject({ order_status: "confirmed", version: 1 });
  });

  test.each([
    ["pending_verification", "delivered"],
    ["confirmed", "completed"],
  ] as const)("rejects invalid transition %s -> %s", async (from, to) => {
    const { error } = await service
      .from("orders")
      .update({ order_status: to })
      .eq("id", orderIds.get(from));
    expect(error).not.toBeNull();
  });

  test("payment status changes do not change order status", async () => {
    const orderId = orderIds.get("pending_verification");
    const { data, error } = await service
      .from("orders")
      .update({ payment_status: "paid" })
      .eq("id", orderId)
      .select("order_status,payment_status")
      .single();
    requireNoError(error, "Independent payment status update failed");
    expect(data).toEqual({
      order_status: "pending_verification",
      payment_status: "paid",
    });
  });

  test("order item snapshots and audit logs cannot be changed or deleted", async () => {
    const snapshotChanges = [
      { name_snapshot: "Changed snapshot" },
      { unit_price_snapshot_minor: 1001 },
      { quantity: 2 },
      { line_total_minor: 2000 },
    ];
    for (const change of snapshotChanges) {
      const { error } = await service
        .from("order_items")
        .update(change)
        .eq("id", itemId);
      expect(error).not.toBeNull();
    }

    const auditId = crypto.randomUUID();
    const { error: auditInsertError } = await service
      .from("audit_logs")
      .insert({
        id: auditId,
        restaurant_id: restaurantId,
        action: "rls_test",
        entity_type: "order",
        entity_id: orderIds.get("pending_verification"),
        metadata: {},
      });
    requireNoError(auditInsertError, "Could not create audit log fixture");

    const { error: auditUpdateError } = await service
      .from("audit_logs")
      .update({ metadata: { changed: true } })
      .eq("id", auditId);
    expect(auditUpdateError).not.toBeNull();

    const { error: auditDeleteError } = await service
      .from("audit_logs")
      .delete()
      .eq("id", auditId);
    expect(auditDeleteError).not.toBeNull();
  });

  test("money totals and order item checks reject invalid values", async () => {
    const invalidOrder = {
      id: crypto.randomUUID(),
      restaurant_id: restaurantId,
      table_session_id: sessionId,
      order_number: 1,
      idempotency_key: `negative-${crypto.randomUUID()}`,
      subtotal_minor: -1,
      tax_minor: 0,
      service_minor: 0,
      discount_minor: 0,
      total_minor: 0,
    };
    const { error: negativeError } = await service
      .from("orders")
      .insert(invalidOrder);
    expect(negativeError).not.toBeNull();

    const { error: totalError } = await service.from("orders").insert({
      ...invalidOrder,
      id: crypto.randomUUID(),
      idempotency_key: `wrong-total-${crypto.randomUUID()}`,
      subtotal_minor: 1000,
      total_minor: 999,
    });
    expect(totalError).not.toBeNull();

    const { error: quantityError } = await service.from("order_items").insert({
      id: crypto.randomUUID(),
      restaurant_id: restaurantId,
      order_id: orderIds.get("pending_verification"),
      menu_item_id: menuItemId,
      name_snapshot: "Invalid quantity",
      unit_price_snapshot_minor: 1000,
      quantity: 51,
      line_total_minor: 51000,
    });
    expect(quantityError).not.toBeNull();

    const { error: lineTotalError } = await service.from("order_items").insert({
      id: crypto.randomUUID(),
      restaurant_id: restaurantId,
      order_id: orderIds.get("pending_verification"),
      menu_item_id: menuItemId,
      name_snapshot: "Invalid line total",
      unit_price_snapshot_minor: 1000,
      quantity: 2,
      line_total_minor: 1000,
    });
    expect(lineTotalError).not.toBeNull();
  });

  test("seeded table tokens are stored as 64-character SHA-256 hashes", async () => {
    const { data, error } = await service
      .from("tables")
      .select("label,public_token_hash")
      .eq("restaurant_id", restaurantId)
      .order("label");
    requireNoError(error, "Could not query seeded tables");
    expect(data).toHaveLength(5);
    for (const table of data ?? []) {
      expect(table.public_token_hash).toMatch(/^[a-f0-9]{64}$/);
    }
  });
});
