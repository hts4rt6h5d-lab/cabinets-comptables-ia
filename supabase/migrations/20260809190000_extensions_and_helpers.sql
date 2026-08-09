-- Extensions
create extension if not exists "pgcrypto" with schema extensions;

-- Reused by every mutable table to keep updated_at accurate without relying
-- on the application layer to remember to set it.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
