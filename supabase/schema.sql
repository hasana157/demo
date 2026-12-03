-- ZahaEd - DRAFT Supabase schema (NOT yet connected to the app, NOT tested).
-- Goal: one shared database, every row belongs to an academy, Row Level Security keeps academies apart.
-- Before real customers: connect the app to this, test with two academies, and review the teacher-level policies.

create table academies (
  id uuid primary key default gen_random_uuid(),
  name text not null, city text, phone text,
  plan text not null default 'free' check (plan in ('free','standard','premium')),
  plan_expires date,
  status text not null default 'active' check (status in ('active','suspended')),
  created_at timestamptz default now()
);

-- one row per logged-in user (Supabase Auth). role 'platform_admin' has academy_id null.
create table profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  academy_id uuid references academies(id) on delete cascade,
  role text not null check (role in ('platform_admin','owner','teacher')),
  name text not null
);

create table teachers (id uuid primary key default gen_random_uuid(), academy_id uuid not null references academies(id) on delete cascade, user_id uuid references auth.users(id), name text not null, phone text, subject text, active boolean default true);
create table students (id uuid primary key default gen_random_uuid(), academy_id uuid not null references academies(id) on delete cascade, name text not null, parent_name text, parent_phone text, active boolean default true);
create table courses  (id uuid primary key default gen_random_uuid(), academy_id uuid not null references academies(id) on delete cascade, name text not null, subjects text);
create table batches  (id uuid primary key default gen_random_uuid(), academy_id uuid not null references academies(id) on delete cascade, course_id uuid references courses(id), teacher_id uuid references teachers(id), name text not null, timing text, monthly_fee int not null default 0);
create table enrollments (academy_id uuid not null references academies(id) on delete cascade, batch_id uuid references batches(id) on delete cascade, student_id uuid references students(id) on delete cascade, primary key (batch_id, student_id));
create table attendance (academy_id uuid not null references academies(id) on delete cascade, date date not null, batch_id uuid references batches(id) on delete cascade, student_id uuid references students(id) on delete cascade, status text not null check (status in ('Present','Absent','Late','Leave')), primary key (date, batch_id, student_id));
create table teacher_attendance (academy_id uuid not null references academies(id) on delete cascade, date date not null, teacher_id uuid references teachers(id) on delete cascade, status text not null, primary key (date, teacher_id));
create table tests (id uuid primary key default gen_random_uuid(), academy_id uuid not null references academies(id) on delete cascade, batch_id uuid references batches(id) on delete cascade, subject text not null, title text not null, date date not null, total int not null);
create table test_marks (academy_id uuid not null references academies(id) on delete cascade, test_id uuid references tests(id) on delete cascade, student_id uuid references students(id) on delete cascade, marks int, remark text, primary key (test_id, student_id));
create table fee_payments (id uuid primary key default gen_random_uuid(), academy_id uuid not null references academies(id) on delete cascade, student_id uuid references students(id), batch_id uuid references batches(id), month text not null, amount int not null check (amount > 0), paid_on date default current_date, note text);

-- subscription payments (JazzCash / Easypaisa) - only the platform admin can approve
create table plan_payments (id uuid primary key default gen_random_uuid(), academy_id uuid not null references academies(id) on delete cascade, plan text not null, months int not null, amount int not null, method text not null check (method in ('jazzcash','easypaisa')), txn_id text not null, sender_number text, status text not null default 'pending' check (status in ('pending','approved','rejected')), created_at timestamptz default now());

-- helpers
create function my_academy() returns uuid language sql stable security definer as $$ select academy_id from profiles where user_id = auth.uid() $$;
create function is_admin()   returns boolean language sql stable security definer as $$ select exists (select 1 from profiles where user_id = auth.uid() and role = 'platform_admin') $$;

-- RLS: a user only sees and changes rows of their own academy
do $$
declare t text;
begin
  foreach t in array array['teachers','students','courses','batches','enrollments','attendance','teacher_attendance','tests','test_marks','fee_payments'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "%s academy isolation" on %I using (academy_id = my_academy()) with check (academy_id = my_academy())', t, t);
  end loop;
end $$;

alter table academies enable row level security;
create policy "own academy" on academies for select using (id = my_academy() or is_admin());
create policy "admin manages academies" on academies for all using (is_admin()) with check (is_admin());

alter table profiles enable row level security;
create policy "own profile" on profiles for select using (user_id = auth.uid() or is_admin());

alter table plan_payments enable row level security;
create policy "academy reads own plan payments" on plan_payments for select using (academy_id = my_academy() or is_admin());
create policy "academy submits plan payment" on plan_payments for insert with check (academy_id = my_academy() and status = 'pending');
create policy "admin reviews plan payments" on plan_payments for update using (is_admin()) with check (is_admin());

-- TODO before launch: teachers should only see their own batches, their students and their tests
-- (add policies using profiles.role = 'teacher' and batches.teacher_id), and block teachers from fee_payments.
