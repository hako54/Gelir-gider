-- Kasa Defteri: hesap ve eşitleme için veritabanı kurulumu.
-- Supabase panelinde SQL Editor > New query > bu dosyanın tamamını yapıştır > Run.
-- Tekrar çalıştırmak güvenlidir.

create table if not exists public.items (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('tx', 'plan', 'debt', 'rem', 'ovr', 'cats', 'set')),
  id         text not null check (length(id) <= 120),
  data       jsonb,
  deleted    boolean not null default false,
  updated_at bigint not null,                        -- cihazdaki değişiklik zamanı (ms); son yazan kazanır
  server_at  timestamptz not null default now(),     -- sunucuya ulaştığı an; "şundan sonra değişenler" sorgusu için
  primary key (user_id, kind, id)
);
create index if not exists items_user_server_at on public.items (user_id, server_at);

-- Her kullanıcı yalnızca kendi kayıtlarını görür ve değiştirir.
alter table public.items enable row level security;
drop policy if exists "Kendi kayitlari" on public.items;
create policy "Kendi kayitlari" on public.items for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.items to authenticated;

-- Daha eski bir değişiklik, daha yenisinin üstüne yazılamaz; sunucu zamanı her yazımda güncellenir.
create or replace function public.items_before_write() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return null;
  end if;
  new.server_at := clock_timestamp();
  return new;
end $$;
drop trigger if exists items_before_write on public.items;
create trigger items_before_write before insert or update on public.items
  for each row execute function public.items_before_write();

-- Uygulama içinden "Hesabı sil" (App Store ve Google Play bunu zorunlu tutuyor).
-- Kullanıcı silinince tüm kayıtları da silinir (on delete cascade).
create or replace function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
