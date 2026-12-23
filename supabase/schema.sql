begin;
create table public.profiles (
  id uuid primary key references auth.users on delete cascade, full_name text not null, business_name text not null,
  email text not null, business_address text not null default '', logo_url text not null default '',
  currency text not null default 'USD', tax_rate numeric not null default 0 check(tax_rate between 0 and 100),
  terms text not null default '', prefix text not null default 'INV'
);
create table public.clients (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null, email text not null, phone text not null default '', address text not null default '',
  created_at timestamptz not null default now(), unique(user_id,id)
);
create table public.invoices (
 id uuid primary key, user_id uuid not null default auth.uid() references auth.users on delete cascade,
 client_id uuid, client jsonb not null, business jsonb not null, invoice_number text not null,
 invoice_date date not null, due_date date not null check(due_date>=invoice_date), subtotal numeric not null,
 tax_rate numeric not null check(tax_rate between 0 and 100), tax numeric not null, discount numeric not null check(discount>=0),
 total numeric not null check(total>=0), status text not null check(status in ('Pending','Paid')), notes text not null default '',
 terms text not null default '',created_at timestamptz not null default now(),unique(user_id,invoice_number),
 foreign key(user_id,client_id) references public.clients(user_id,id) on delete set null (client_id)
);
create table public.invoice_items (
 id uuid primary key default gen_random_uuid(),invoice_id uuid not null references public.invoices on delete cascade,
 position integer not null,description text not null, quantity numeric not null check(quantity>0),
 unit_price numeric not null check(unit_price>=0),total numeric generated always as (round(quantity*unit_price,2)) stored
);
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
create policy owner on public.profiles for all to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy owner on public.clients for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy owner on public.invoices for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy owner on public.invoice_items for all to authenticated using(exists(select 1 from public.invoices i where i.id=invoice_id and i.user_id=auth.uid())) with check(exists(select 1 from public.invoices i where i.id=invoice_id and i.user_id=auth.uid()));
grant select,insert,update,delete on public.profiles,public.clients,public.invoices,public.invoice_items to authenticated;
create function public.save_invoice(doc jsonb) returns void language plpgsql security invoker set search_path=public as $$
declare c jsonb:=doc->'client'; iid uuid:=(doc->>'id')::uuid; cid uuid:=nullif(doc->>'client_id','')::uuid;
 sub numeric; taxes numeric; disc numeric:=(doc->>'discount')::numeric;
begin
 if auth.uid() is null or jsonb_array_length(doc->'items')<1 then raise exception 'Invoice requires an owner and items'; end if;
 select sum(round((x->>'quantity')::numeric*(x->>'unit_price')::numeric,2)) into sub from jsonb_array_elements(doc->'items') x;
 taxes:=round(sub*(doc->>'tax_rate')::numeric/100,2);
 if cid is not null then
 insert into clients(id,user_id,name,email,phone,address) values(cid,auth.uid(),c->>'name',c->>'email',c->>'phone',c->>'address') on conflict(id) do nothing;
 end if;
 insert into invoices(id,user_id,client_id,client,business,invoice_number,invoice_date,due_date,subtotal,tax_rate,tax,discount,total,status,notes,terms)
 values(iid,auth.uid(),cid,c,doc->'business',doc->>'invoice_number',(doc->>'invoice_date')::date,(doc->>'due_date')::date,sub,(doc->>'tax_rate')::numeric,taxes,disc,sub+taxes-disc,doc->>'status',doc->>'notes',doc->>'terms')
 on conflict(id) do update set client_id=excluded.client_id,client=excluded.client,business=excluded.business,
 invoice_date=excluded.invoice_date,due_date=excluded.due_date,subtotal=excluded.subtotal,tax_rate=excluded.tax_rate,
 tax=excluded.tax,discount=excluded.discount,total=excluded.total,status=excluded.status,notes=excluded.notes,terms=excluded.terms;
 delete from invoice_items where invoice_id=iid;
 insert into invoice_items(invoice_id,position,description,quantity,unit_price)
 select iid,ord::int,x->>'description',(x->>'quantity')::numeric,(x->>'unit_price')::numeric from jsonb_array_elements(doc->'items') with ordinality a(x,ord);
end; $$;
revoke all on function public.save_invoice(jsonb) from public,anon;
grant execute on function public.save_invoice(jsonb) to authenticated;
commit;
