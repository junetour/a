-- =============================================================
-- 상현투어 데이터베이스 (Supabase / PostgreSQL)
-- Supabase > SQL Editor 에 통째로 붙여 넣고 실행하세요.
-- 관리자 계정: Authentication > Users 에서 만든 뒤
--   insert into admins(user_id) values ('<그 사용자의 UUID>');
-- Authentication > Providers > Email 에서 "Allow new users to sign up" 은 끄세요.
-- =============================================================

create extension if not exists pgcrypto;

-- 관리자 목록
create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

-- 상품
create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  code text, title text not null, region text, airport text, nights text,
  price_adult integer default 0, price_child integer default 0, price_infant integer default 0,
  badge text, image text, summary text,
  itinerary jsonb default '[]'::jsonb,           -- [{day,title,desc,meals,hotel}]
  includes text, excludes text,
  special_terms boolean default false,           -- 무안출발 전세기 = true (특별약관)
  visible boolean default true, featured boolean default false, sort integer default 0,
  created_at timestamptz default now()
);

-- 출발일 = 행사 (요금·좌석 + 정산 원가)
create table if not exists departures (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references products(id) on delete cascade,
  dep_date date not null, ret_date date,
  out_flight text, in_flight text,
  price_adult integer default 0, price_child integer default 0, price_infant integer default 0,
  seats_total integer default 0,
  status text default '예약가능',                -- 예약가능 / 마감임박 / 예약마감
  -- 정산(관리자 전용)
  land_vendor text, airline text,
  air_cost integer default 0,                    -- 항공 1인 원가
  air_block_total integer default 0,             -- 전세기 블록 총액(있으면 이 금액 우선)
  land_usd numeric default 0,                    -- 지상비 1인 (USD)
  fx numeric default 0,                          -- 적용 환율
  ins_cost integer default 0, escort_cost integer default 0, etc_cost integer default 0,
  paid_air integer default 0, paid_land_usd numeric default 0,
  settled boolean default false, memo text,
  created_at timestamptz default now()
);

-- 거래 여행사 (B2B)
create table if not exists agencies (
  id uuid primary key default gen_random_uuid(),
  name text not null, biz_no text, manager text, phone text, email text,
  comm_rate numeric default 0,                   -- 기본 커미션율 %
  settle_mode text default 'net' check (settle_mode in ('net','gross')),  -- net: 판매가-커미션 입금 / gross: 총액 입금 후 커미션 지급
  active boolean default true, memo text,
  created_at timestamptz default now()
);

-- 예약 (직판 B2C / 여행사 B2B)
create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  departure_id uuid references departures(id) on delete restrict,
  channel text default 'b2c' check (channel in ('b2c','b2b')),
  agency_id uuid references agencies(id) on delete set null,
  comm_rate numeric default 0, settle_mode text default 'net' check (settle_mode in ('net','gross')),
  name text not null, phone text, email text,
  adults integer default 0, children integer default 0, infants integer default 0,
  price_adult integer, price_child integer, price_infant integer,   -- 비우면 출발일 요금 사용
  extra integer default 0,                       -- 싱글차지 등 추가 매출
  paid integer default 0,                        -- 받은 금액 합계
  comm_paid integer default 0,                   -- 여행사에 지급한 커미션 (gross 방식)
  cancel_fee integer default 0, refund_paid integer default 0,
  status text default '예약신청',                -- 예약신청 / 입금대기 / 예약확정 / 취소
  source text default 'admin',                   -- web / admin
  memo text,
  created_at timestamptz default now()
);

-- 여행자 명단 (여권 정보: 관리자만)
create table if not exists travelers (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references bookings(id) on delete cascade,
  kor_name text, eng_surname text, eng_given text, gender text, birth date,
  passport_no text, passport_exp date, phone text, room text, memo text,
  created_at timestamptz default now()
);

-- 상담 신청
create table if not exists consults (
  id uuid primary key default gen_random_uuid(),
  kind text default '패키지', name text not null, phone text not null,
  destination text, airport text, pref_date date, pref_time text, message text,
  status text default '신규', memo text,
  created_at timestamptz default now()
);

-- 공지사항
create table if not exists notices (
  id uuid primary key default gen_random_uuid(),
  title text not null, body text, pinned boolean default false, visible boolean default true,
  created_at timestamptz default now()
);

-- 회사 정보
create table if not exists settings (
  id integer primary key default 1, data jsonb default '{}'::jsonb
);

-- ---------------- 보안 (RLS) ----------------
alter table admins enable row level security;
alter table products enable row level security;
alter table departures enable row level security;
alter table agencies enable row level security;
alter table bookings enable row level security;
alter table travelers enable row level security;
alter table consults enable row level security;
alter table notices enable row level security;
alter table settings enable row level security;

create policy admins_self on admins for select using (user_id = auth.uid());

-- 관리자: 모든 표 읽기·쓰기
create policy a_products on products for all using (is_admin()) with check (is_admin());
create policy a_departures on departures for all using (is_admin()) with check (is_admin());
create policy a_agencies on agencies for all using (is_admin()) with check (is_admin());
create policy a_bookings on bookings for all using (is_admin()) with check (is_admin());
create policy a_travelers on travelers for all using (is_admin()) with check (is_admin());
create policy a_consults on consults for all using (is_admin()) with check (is_admin());
create policy a_notices on notices for all using (is_admin()) with check (is_admin());
create policy a_settings on settings for all using (is_admin()) with check (is_admin());

-- 손님(로그인 없음): 공개 상품·공지·회사정보 읽기, 상담 신청 쓰기
create policy p_products on products for select using (visible);
create policy p_notices on notices for select using (visible);
create policy p_settings on settings for select using (true);
create policy p_consults on consults for insert with check (status = '신규');

-- 손님에게 보이는 출발일 (원가 항목은 빼고)
create or replace view public_departures as
  select d.id, d.product_id, d.dep_date, d.ret_date, d.out_flight, d.in_flight,
         d.price_adult, d.price_child, d.price_infant, d.status
  from departures d join products p on p.id = d.product_id
  where p.visible;
grant select on public_departures to anon, authenticated;

-- 홈페이지 예약 신청 (직판)
create or replace function submit_booking(
  p_departure_id uuid, p_name text, p_phone text, p_email text,
  p_adults int, p_children int, p_infants int, p_memo text
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_status text;
begin
  select status into v_status from departures where id = p_departure_id;
  if v_status is null then raise exception '출발일을 찾을 수 없습니다'; end if;
  if v_status = '예약마감' then raise exception '예약이 마감된 출발일입니다'; end if;
  if coalesce(p_adults,0) + coalesce(p_children,0) + coalesce(p_infants,0) < 1 then raise exception '인원을 선택해 주세요'; end if;
  if length(coalesce(p_name,'')) < 2 or length(regexp_replace(coalesce(p_phone,''),'[^0-9]','','g')) < 9 then raise exception '이름과 연락처를 확인해 주세요'; end if;
  insert into bookings (departure_id, channel, name, phone, email, adults, children, infants, status, source, memo)
  values (p_departure_id, 'b2c', trim(p_name), p_phone, p_email, greatest(p_adults,0), greatest(p_children,0), greatest(p_infants,0), '예약신청', 'web', left(p_memo, 1000))
  returning id into v_id;
  return v_id;
end $$;
grant execute on function submit_booking to anon, authenticated;

-- 예약 조회 (이름 + 연락처가 모두 맞을 때만)
create or replace function lookup_booking(p_name text, p_phone text)
returns table (id uuid, product_title text, dep_date date, ret_date date, adults int, children int, infants int, status text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select b.id, p.title, d.dep_date, d.ret_date, b.adults, b.children, b.infants, b.status, b.created_at
  from bookings b join departures d on d.id = b.departure_id join products p on p.id = d.product_id
  where trim(b.name) = trim(p_name)
    and regexp_replace(coalesce(b.phone,''),'[^0-9]','','g') = regexp_replace(coalesce(p_phone,''),'[^0-9]','','g')
    and length(regexp_replace(coalesce(p_phone,''),'[^0-9]','','g')) >= 9
  order by d.dep_date desc limit 20;
$$;
grant execute on function lookup_booking to anon, authenticated;

insert into settings (id, data) values (1, '{}'::jsonb) on conflict (id) do nothing;
