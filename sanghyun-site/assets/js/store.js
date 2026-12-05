/*
 * 상현투어 데이터 저장소
 *  - 실제 운영: Supabase (config.js 에 주소·키를 넣으면 자동 전환)
 *  - 데모 모드: 이 브라우저의 localStorage 에 저장 (연결 전 시험용)
 */
(function () {
  const cfg = window.SH_CONFIG || {};
  const LIVE = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);
  const CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
  const TABLES = ['products', 'departures', 'agencies', 'bookings', 'travelers', 'consults', 'notices'];
  const uid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
  const now = () => new Date().toISOString();
  const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const plus = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return ymd(d); };

  // ---------- 기본 상품 (처음 한 번 넣는 내용) ----------
  const INCLUDES = '왕복 항공료 · 유류할증료 (발권 시점 기준)\n일정상 호텔 숙박 (2인 1실)\n일정상 식사 · 관광 · 입장료\n전용 차량 · 한국인 가이드\n해외 여행자보험';
  const EXCLUDES = '개인 경비 · 개인 음료\n싱글 차지 (1인 객실 사용 시)\n[상품별 불포함 항목]';
  const days = (arr) => arr.map((x, i) => ({ day: i + 1, title: x[0], desc: x[1] || '', meals: x[2] || '', hotel: x[3] || '' }));
  const DEFAULT_PRODUCTS = [
    { code: 'DAD-M-35', title: '다낭 고품격 노팁·노옵션', region: '베트남', airport: '무안', nights: '3박 5일', price_adult: 1199000, price_child: 0, price_infant: 0, badge: '노팁·노옵션', image: 'assets/img/danang_bana.jpg', summary: '바나힐·호이안·미케비치를 여유롭게 둘러보는 노팁·노옵션 일정', special_terms: true, featured: true, sort: 1,
      itinerary: days([['무안 출발 → 다낭 도착', '공항 미팅 후 출발, 도착 후 호텔 체크인', '기내식', '[호텔명]'], ['바나힐 · 골든브릿지', '[세부 일정]', '조·중·석', '[호텔명]'], ['호이안 올드타운', '[세부 일정]', '조·중·석', '[호텔명]'], ['다낭 시내 · 미케비치', '[세부 일정] 후 공항 이동', '조·중·석', '기내'], ['무안 도착', '', '', '']]) },
    { code: 'CXR-M-35', title: '나트랑 호핑+사막+머드온천', region: '베트남', airport: '무안', nights: '3박 5일', price_adult: 0, price_child: 0, price_infant: 0, badge: '호핑+사막', image: 'assets/img/nhatrang_beach.jpg', summary: '섬 호핑 투어, 사막 지프 투어, 머드 온천까지 즐기는 일정', special_terms: true, featured: true, sort: 2,
      itinerary: days([['무안 출발 → 나트랑 도착', '', '기내식', '[호텔명]'], ['섬 호핑 투어', '[세부 일정]', '조·중·석', '[호텔명]'], ['사막 지프 투어', '[세부 일정]', '조·중·석', '[호텔명]'], ['머드 온천 · 시내', '[세부 일정] 후 공항 이동', '조·중·석', '기내'], ['무안 도착', '', '', '']]) },
    { code: 'BKK-M-46', title: '방콕·파타야 고품격', region: '태국', airport: '무안', nights: '4박 6일', price_adult: 1439000, price_child: 0, price_infant: 0, badge: '고품격', image: 'assets/img/pattaya_beach.jpg', summary: '방콕 왕궁·사원과 파타야 산호섬을 함께 즐기는 일정', special_terms: true, featured: true, sort: 3,
      itinerary: days([['무안 출발 → 방콕 도착', '', '기내식', '[호텔명]'], ['왕궁 · 왓아룬', '[세부 일정]', '조·중·석', '[호텔명]'], ['파타야 이동 · 산호섬', '[세부 일정]', '조·중·석', '[호텔명]'], ['파타야', '[세부 일정]', '조·중·석', '[호텔명]'], ['방콕 시내', '[세부 일정] 후 공항 이동', '조·중·석', '기내'], ['무안 도착', '', '', '']]) },
    { code: 'VTE-M-35', title: '라오스 블루라군·카약킹 고품격', region: '라오스', airport: '무안', nights: '3박 5일', price_adult: 1249000, price_child: 0, price_infant: 0, badge: '고품격', image: 'assets/img/laos_bluelagoon.jpg', summary: '비엔티안과 방비엥, 블루라군 물놀이와 카약킹', special_terms: true, featured: true, sort: 4,
      itinerary: days([['무안 출발 → 비엔티안 도착', '', '기내식', '[호텔명]'], ['방비엥 이동 · 블루라군', '[세부 일정]', '조·중·석', '[호텔명]'], ['카약킹 · 액티비티', '[세부 일정]', '조·중·석', '[호텔명]'], ['비엔티안 시내', '[세부 일정] 후 공항 이동', '조·중·석', '기내'], ['무안 도착', '', '', '']]) },
    { code: 'HAN-35', title: '하노이·하롱베이 리피터', region: '베트남', airport: '', nights: '3박 5일', price_adult: 0, price_child: 0, price_infant: 0, badge: '리피터', image: 'assets/img/halong_sailing.jpg', summary: '하롱베이 크루즈와 하노이 시내', special_terms: false, featured: true, sort: 5,
      itinerary: days([['출발 → 하노이 도착', '', '기내식', '[호텔명]'], ['하롱베이 크루즈', '[세부 일정]', '조·중·석', '[호텔명]'], ['하롱', '[세부 일정]', '조·중·석', '[호텔명]'], ['하노이 시내', '[세부 일정] 후 공항 이동', '조·중·석', '기내'], ['한국 도착', '', '', '']]) },
    { code: 'SGN-35', title: '미토·구찌·붕따우 + 마사지', region: '베트남', airport: '', nights: '3박 5일', price_adult: 0, price_child: 0, price_infant: 0, badge: '마사지 포함', image: 'assets/img/vungtau_beach.jpg', summary: '메콩강 미토, 구찌터널, 붕따우 해변과 마사지', special_terms: false, featured: true, sort: 6,
      itinerary: days([['출발 → 호치민 도착', '', '기내식', '[호텔명]'], ['메콩강 미토', '[세부 일정]', '조·중·석', '[호텔명]'], ['구찌터널 · 붕따우', '[세부 일정]', '조·중·석', '[호텔명]'], ['시내 · 마사지', '[세부 일정] 후 공항 이동', '조·중·석', '기내'], ['한국 도착', '', '', '']]) }
  ].map((p) => Object.assign({ includes: INCLUDES, excludes: EXCLUDES, visible: true }, p));

  // ---------- 데모 모드 ----------
  const KEY = 'sanghyun_demo_v1';
  let mem = null;
  function demoLoad() {
    if (mem) return mem;
    try { const raw = localStorage.getItem(KEY); if (raw) mem = JSON.parse(raw); } catch (e) {}
    if (!mem) mem = demoSeed();
    return mem;
  }
  function demoSave() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }
  function demoSeed() {
    const db = {}; TABLES.forEach((t) => (db[t] = []));
    db.settings = {};
    DEFAULT_PRODUCTS.forEach((p) => db.products.push(Object.assign({ id: uid(), created_at: now() }, JSON.parse(JSON.stringify(p)))));
    const P = db.products;
    const dep = (p, d, extra) => Object.assign({ id: uid(), product_id: p.id, dep_date: plus(d), ret_date: plus(d + 4), out_flight: '[편명] [시각]', in_flight: '[편명] [시각]', price_adult: p.price_adult, price_child: p.price_child, price_infant: p.price_infant, seats_total: 30, status: '예약가능', land_vendor: '[랜드사]', airline: '[항공사]', air_cost: 430000, air_block_total: 0, land_usd: 230, fx: 1450, ins_cost: 15000, escort_cost: 600000, etc_cost: 200000, paid_air: 0, paid_land_usd: 0, settled: false, memo: '데모 예시', created_at: now() }, extra || {});
    db.departures.push(dep(P[0], 15), dep(P[0], 22, { status: '마감임박' }), dep(P[2], 22, { ret_date: plus(27), air_cost: 520000, land_usd: 290 }), dep(P[3], 29, { air_cost: 450000, land_usd: 260 }));
    const ag1 = { id: uid(), name: '[A여행사] (예시)', manager: '[담당자]', phone: '[연락처]', email: '', biz_no: '', comm_rate: 9, settle_mode: 'net', active: true, memo: '데모 예시', created_at: now() };
    const ag2 = { id: uid(), name: '[B여행사] (예시)', manager: '[담당자]', phone: '[연락처]', email: '', biz_no: '', comm_rate: 8, settle_mode: 'gross', active: true, memo: '데모 예시', created_at: now() };
    db.agencies.push(ag1, ag2);
    const D = db.departures;
    const bk = (d, extra) => Object.assign({ id: uid(), departure_id: d.id, channel: 'b2c', agency_id: null, comm_rate: 0, settle_mode: 'net', name: '[예약자] (예시)', phone: '010-0000-0000', email: '', adults: 2, children: 0, infants: 0, extra: 0, paid: 0, comm_paid: 0, refund_paid: 0, cancel_fee: 0, status: '예약신청', source: 'admin', memo: '데모 예시', created_at: now() }, extra || {});
    db.bookings.push(
      bk(D[0], { adults: 4, paid: 4796000, status: '예약확정' }),
      bk(D[0], { adults: 2, children: 1, paid: 600000, status: '입금대기' }),
      bk(D[0], { channel: 'b2b', agency_id: ag1.id, name: '[A여행사] 고객 6명', comm_rate: 9, settle_mode: 'net', adults: 6, paid: 6546540, status: '예약확정' }),
      bk(D[0], { channel: 'b2b', agency_id: ag2.id, name: '[B여행사] 고객 4명', comm_rate: 8, settle_mode: 'gross', adults: 4, paid: 4796000, status: '예약확정' }),
      bk(D[2], { adults: 2, paid: 2878000, status: '예약확정' }),
      bk(D[2], { channel: 'b2b', agency_id: ag1.id, name: '[A여행사] 고객 3명', comm_rate: 9, settle_mode: 'net', adults: 3, status: '입금대기' })
    );
    db.consults.push({ id: uid(), kind: '패키지', name: '[이름] (예시)', phone: '010-0000-0000', destination: '다낭', airport: '무안', pref_date: plus(2), pref_time: '오전 (9~12시)', message: '[문의 내용]', status: '신규', memo: '', created_at: now() });
    db.notices.push({ id: uid(), title: '여권 유효기간을 꼭 확인해 주세요', body: '출발일 기준 여권 유효기간이 6개월 이상 남아 있어야 합니다.', pinned: true, visible: true, created_at: now() });
    mem = db; demoSave();
    return db;
  }

  // ---------- 운영 모드 (Supabase) ----------
  let sbp = null;
  function client() {
    if (sbp) return sbp;
    sbp = new Promise((resolve, reject) => {
      if (window.supabase && window.supabase.createClient) return resolve(window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY));
      const s = document.createElement('script'); s.src = CDN;
      s.onload = () => resolve(window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY));
      s.onerror = () => reject(new Error('데이터베이스 연결 라이브러리를 불러오지 못했습니다.'));
      document.head.appendChild(s);
    });
    return sbp;
  }
  const chk = (r) => { if (r.error) throw new Error(r.error.message); return r.data; };

  // ---------- 공통 API ----------
  const Store = {
    LIVE, uid, ymd, plus, DEFAULT_PRODUCTS,
    async list(table, order) {
      if (LIVE) { const c = await client(); let q = c.from(table).select('*'); if (order) q = q.order(order[0], { ascending: order[1] !== false }); return chk(await q); }
      const rows = (demoLoad()[table] || []).slice();
      if (order) rows.sort((a, b) => ((a[order[0]] || '') > (b[order[0]] || '') ? 1 : -1) * (order[1] === false ? -1 : 1));
      return rows;
    },
    async insert(table, row) {
      const r = Object.assign({}, row); delete r.id;
      if (LIVE) { const c = await client(); return chk(await c.from(table).insert(r).select().single()); }
      const db = demoLoad(); const out = Object.assign({ id: uid(), created_at: now() }, r); db[table].push(out); demoSave(); return out;
    },
    async update(table, id, patch) {
      const p = Object.assign({}, patch); delete p.id; delete p.created_at;
      if (LIVE) { const c = await client(); return chk(await c.from(table).update(p).eq('id', id).select().single()); }
      const db = demoLoad(); const row = db[table].find((x) => x.id === id); if (row) Object.assign(row, p); demoSave(); return row;
    },
    async remove(table, id) {
      if (LIVE) { const c = await client(); chk(await c.from(table).delete().eq('id', id)); return; }
      const db = demoLoad(); db[table] = db[table].filter((x) => x.id !== id); demoSave();
    },
    async getSettings() {
      let data = {};
      try {
        if (LIVE) { const c = await client(); const r = await c.from('settings').select('data').eq('id', 1).maybeSingle(); data = (r.data && r.data.data) || {}; }
        else data = demoLoad().settings || {};
      } catch (e) {}
      return Object.assign({}, cfg.COMPANY || {}, data);
    },
    async saveSettings(data) {
      if (LIVE) { const c = await client(); chk(await c.from('settings').upsert({ id: 1, data })); return; }
      demoLoad().settings = data; demoSave();
    },
    // 홈페이지(손님)용
    async publicProducts() {
      if (LIVE) { const c = await client(); return chk(await c.from('products').select('*').eq('visible', true).order('sort')); }
      return demoLoad().products.filter((p) => p.visible).sort((a, b) => (a.sort || 0) - (b.sort || 0));
    },
    async publicDepartures() {
      const today = ymd(new Date());
      if (LIVE) { const c = await client(); return chk(await c.from('public_departures').select('*').gte('dep_date', today).order('dep_date')); }
      return demoLoad().departures.filter((d) => d.dep_date >= today).sort((a, b) => (a.dep_date > b.dep_date ? 1 : -1))
        .map((d) => ({ id: d.id, product_id: d.product_id, dep_date: d.dep_date, ret_date: d.ret_date, out_flight: d.out_flight, in_flight: d.in_flight, price_adult: d.price_adult, price_child: d.price_child, price_infant: d.price_infant, status: d.status }));
    },
    async publicNotices() {
      if (LIVE) { const c = await client(); return chk(await c.from('notices').select('id,title,body,pinned,created_at').eq('visible', true).order('created_at', { ascending: false }).limit(10)); }
      return demoLoad().notices.filter((x) => x.visible).sort((a, b) => (b.pinned - a.pinned) || (a.created_at < b.created_at ? 1 : -1));
    },
    async submitConsult(row) {
      const r = { kind: row.kind, name: row.name, phone: row.phone, destination: row.destination || '', airport: row.airport || '', pref_date: row.pref_date || null, pref_time: row.pref_time || '', message: row.message || '' };
      if (LIVE) { const c = await client(); chk(await c.from('consults').insert(Object.assign({ status: '신규' }, r))); return true; }
      await Store.insert('consults', Object.assign({ status: '신규', memo: '' }, r)); return true;
    },
    async submitBooking(row) {
      if (LIVE) {
        const c = await client();
        return chk(await c.rpc('submit_booking', { p_departure_id: row.departure_id, p_name: row.name, p_phone: row.phone, p_email: row.email || '', p_adults: row.adults, p_children: row.children, p_infants: row.infants, p_memo: row.memo || '' }));
      }
      const db = demoLoad(); const d = db.departures.find((x) => x.id === row.departure_id); if (!d) throw new Error('출발일을 찾을 수 없습니다.');
      const out = await Store.insert('bookings', { departure_id: d.id, channel: 'b2c', agency_id: null, comm_rate: 0, settle_mode: 'net', name: row.name, phone: row.phone, email: row.email || '', adults: row.adults, children: row.children, infants: row.infants, extra: 0, paid: 0, comm_paid: 0, refund_paid: 0, cancel_fee: 0, status: '예약신청', source: 'web', memo: row.memo || '' });
      return out.id;
    },
    async lookup(name, phone) {
      const clean = (s) => String(s || '').replace(/[^0-9]/g, '');
      if (LIVE) { const c = await client(); return chk(await c.rpc('lookup_booking', { p_name: name, p_phone: phone })); }
      const db = demoLoad();
      return db.bookings.filter((b) => b.name.trim() === String(name).trim() && clean(b.phone) === clean(phone)).map((b) => {
        const d = db.departures.find((x) => x.id === b.departure_id) || {}; const p = db.products.find((x) => x.id === d.product_id) || {};
        return { id: b.id, product_title: p.title, dep_date: d.dep_date, ret_date: d.ret_date, adults: b.adults, children: b.children, infants: b.infants, status: b.status, created_at: b.created_at };
      });
    },
    // 관리자 로그인
    async signIn(email, password) {
      if (LIVE) {
        const c = await client(); chk(await c.auth.signInWithPassword({ email, password }));
        const ok = await Store.isAdmin(); if (!ok) { await c.auth.signOut(); throw new Error('관리자로 등록되지 않은 계정입니다.'); }
        return true;
      }
      try { sessionStorage.setItem('sh_demo_login', '1'); } catch (e) {}
      Store._demoLogin = true; return true;
    },
    async signOut() {
      if (LIVE) { const c = await client(); await c.auth.signOut(); return; }
      try { sessionStorage.removeItem('sh_demo_login'); } catch (e) {}
      Store._demoLogin = false;
    },
    async isAdmin() {
      if (LIVE) {
        const c = await client(); const u = (await c.auth.getUser()).data.user; if (!u) return false;
        const r = await c.from('admins').select('user_id').eq('user_id', u.id).maybeSingle(); return !!r.data;
      }
      try { return Store._demoLogin || sessionStorage.getItem('sh_demo_login') === '1'; } catch (e) { return !!Store._demoLogin; }
    },
    async addDefaultProducts() {
      for (const p of DEFAULT_PRODUCTS) await Store.insert('products', JSON.parse(JSON.stringify(p)));
    },
    resetDemo() { if (LIVE) return; try { localStorage.removeItem(KEY); } catch (e) {} mem = null; demoLoad(); },
    clearDemo() { if (LIVE) return; const db = {}; TABLES.forEach((t) => (db[t] = [])); db.settings = {}; mem = db; demoSave(); }
  };
  window.SHStore = Store;
})();
