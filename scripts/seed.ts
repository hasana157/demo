import { loadEnvConfig } from "@next/env";
import { createHash, randomBytes } from "node:crypto";
import type { createAdminClient } from "../src/lib/supabase/admin";

loadEnvConfig(process.cwd());

let supabase: ReturnType<typeof createAdminClient>;

const restaurantId = "10000000-0000-4000-8000-000000000001";

const categories = [
  { id: "20000000-0000-4000-8000-000000000001", name: "Tikka & BBQ" },
  { id: "20000000-0000-4000-8000-000000000002", name: "Curries & Rice" },
  { id: "20000000-0000-4000-8000-000000000003", name: "Drinks & Sides" },
] as const;

const tables = [
  { id: "30000000-0000-4000-8000-000000000001", label: "T01" },
  { id: "30000000-0000-4000-8000-000000000002", label: "T02" },
  { id: "30000000-0000-4000-8000-000000000003", label: "T03" },
  { id: "30000000-0000-4000-8000-000000000004", label: "T04" },
  { id: "30000000-0000-4000-8000-000000000005", label: "T05" },
] as const;

const menuItems = [
  { name: "Chicken Tikka", category: 0, price: 55000 },
  { name: "Malai Boti", category: 0, price: 65000 },
  { name: "Seekh Kebab", category: 0, price: 45000 },
  { name: "Behari Boti", category: 0, price: 70000 },
  { name: "Chicken Biryani", category: 1, price: 40000 },
  { name: "Mutton Pulao", category: 1, price: 65000 },
  { name: "Chicken Karahi", category: 1, price: 85000 },
  { name: "Fresh Naan", category: 2, price: 6000 },
  { name: "Raita", category: 2, price: 8000 },
  { name: "Mint Lemonade", category: 2, price: 15000 },
  { name: "Sweet Lassi", category: 2, price: 18000 },
  { name: "Soft Drink", category: 2, price: 10000, available: false },
] as const;

const users = [
  {
    email: "owner@tikkamehal.test",
    password: "Dev-Only-Owner-2026!",
    fullName: "Development Owner",
    role: "owner",
    active: true,
  },
  {
    email: "manager@tikkamehal.test",
    password: "Dev-Only-Manager-2026!",
    fullName: "Development Manager",
    role: "manager",
    active: true,
  },
  {
    email: "waiter@tikkamehal.test",
    password: "Dev-Only-Waiter-2026!",
    fullName: "Development Waiter",
    role: "waiter",
    active: true,
  },
  {
    email: "kitchen@tikkamehal.test",
    password: "Dev-Only-Kitchen-2026!",
    fullName: "Development Kitchen",
    role: "kitchen",
    active: true,
  },
  {
    email: "inactive@tikkamehal.test",
    password: "Dev-Only-Inactive-2026!",
    fullName: "Inactive Development Staff",
    role: "waiter",
    active: false,
  },
] as const;

async function seedRestaurant() {
  const { error } = await supabase.from("restaurants").upsert(
    {
      id: restaurantId,
      name: "TikKaMehal Development",
      timezone: "Asia/Karachi",
      currency: "PKR",
      configuration: {},
    },
    { onConflict: "id" },
  );
  if (error) throw new Error(`Could not seed restaurant: ${error.message}`);
}

async function seedCategories() {
  const rows = categories.map((category, sort_order) => ({
    ...category,
    restaurant_id: restaurantId,
    sort_order,
    active: true,
  }));
  const { error } = await supabase
    .from("categories")
    .upsert(rows, { onConflict: "id" });
  if (error) throw new Error(`Could not seed categories: ${error.message}`);
}

async function seedTables() {
  for (const table of tables) {
    const { data: existing, error: lookupError } = await supabase
      .from("tables")
      .select("id")
      .eq("restaurant_id", restaurantId)
      .eq("label", table.label)
      .maybeSingle();

    if (lookupError) {
      throw new Error(`Could not check table ${table.label}: ${lookupError.message}`);
    }
    if (existing) continue;

    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const { data: inserted, error } = await supabase
      .from("tables")
      .upsert(
        {
          ...table,
          restaurant_id: restaurantId,
          public_token_hash: tokenHash,
          active: true,
        },
        { onConflict: "restaurant_id,label", ignoreDuplicates: true },
      )
      .select("id,public_token_hash")
      .maybeSingle();

    if (error) throw new Error(`Could not seed table ${table.label}: ${error.message}`);
    if (inserted?.public_token_hash === tokenHash) {
      console.log(`QR token for ${table.label} (copy now; only its hash is stored): ${token}`);
    }
  }
}

async function seedMenuItems() {
  const rows = menuItems.map((item, index) => ({
    id: `40000000-0000-4000-8000-${(index + 1).toString().padStart(12, "0")}`,
    restaurant_id: restaurantId,
    category_id: categories[item.category].id,
    name: item.name,
    description: null,
    price_minor: item.price,
    available: "available" in item ? item.available : true,
    active: true,
    image_path: null,
  }));

  const { error } = await supabase
    .from("menu_items")
    .upsert(rows, { onConflict: "id" });
  if (error) throw new Error(`Could not seed menu items: ${error.message}`);
}

async function getOrCreateUser(email: string, password: string) {
  const { data, error } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (error) throw new Error(`Could not list seed users: ${error.message}`);

  const existing = data.users.find((user) => user.email === email);
  if (existing) return existing.id;

  const { data: created, error: createError } =
    await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { seeded: true },
    });
  if (createError) {
    throw new Error(`Could not create seed user ${email}: ${createError.message}`);
  }
  if (!created.user) throw new Error(`Supabase did not return user ${email}.`);
  return created.user.id;
}

async function seedProfiles() {
  for (const user of users) {
    const userId = await getOrCreateUser(user.email, user.password);
    const { error } = await supabase.from("profiles").upsert(
      {
        user_id: userId,
        restaurant_id: restaurantId,
        full_name: user.fullName,
        role: user.role,
        active: user.active,
      },
      { onConflict: "user_id" },
    );
    if (error) {
      throw new Error(`Could not seed profile for ${user.email}: ${error.message}`);
    }
  }
}

async function main() {
  const { env } = await import("../src/lib/env");
  if (env.APP_ENV !== "development") {
    throw new Error("Refusing to seed unless APP_ENV=development.");
  }

  const { createAdminClient: createAdmin } = await import(
    "../src/lib/supabase/admin"
  );
  supabase = createAdmin();

  await seedRestaurant();
  await seedCategories();
  await seedTables();
  await seedMenuItems();
  await seedProfiles();
  console.log("Development seed completed.");
}

main().catch((error: unknown) => {
  console.error("Development seed failed:", error);
  process.exitCode = 1;
});
