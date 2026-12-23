create table if not exists app_runtime (
  key text primary key,
  value text not null
);

create table if not exists demo_store (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);
