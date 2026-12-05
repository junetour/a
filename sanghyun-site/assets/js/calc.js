/* 상현투어 정산 계산 (홈페이지·관리자 공통) */
(function () {
  const n = (v) => Number(v) || 0;

  // 예약 1건 계산
  function booking(b, dep) {
    dep = dep || {};
    const pa = n(b.adults), pc = n(b.children), pi = n(b.infants);
    const pA = n(b.price_adult || dep.price_adult), pC = n(b.price_child || dep.price_child), pI = n(b.price_infant || dep.price_infant);
    const cancelled = b.status === '취소';
    const listGross = pa * pA + pc * pC + pi * pI + n(b.extra);
    const gross = cancelled ? n(b.cancel_fee) : listGross;
    const isB2B = b.channel === 'b2b';
    const rate = isB2B ? n(b.comm_rate) : 0;
    const comm = cancelled ? 0 : Math.round(gross * rate / 100);
    const mode = b.settle_mode || 'net';
    const due = isB2B && mode === 'net' ? gross - comm : gross;
    const recvLeft = due - n(b.paid) + n(b.refund_paid);
    const commLeft = isB2B && mode === 'gross' ? comm - n(b.comm_paid) : 0;
    return {
      pax: cancelled ? 0 : pa + pc + pi, seats: cancelled ? 0 : pa + pc, listGross, gross, comm, due, recvLeft, commLeft, isB2B, cancelled,
      net: gross - comm
    };
  }

  // 행사(출발일) 1건 정산
  function departure(dep, bookings) {
    const list = (bookings || []).filter((b) => b.departure_id === dep.id);
    const rows = list.map((b) => ({ b, c: booking(b, dep) }));
    const sum = (f) => rows.reduce((a, r) => a + f(r), 0);
    const b2c = sum((r) => (r.c.isB2B ? 0 : r.c.gross));
    const b2b = sum((r) => (r.c.isB2B ? r.c.gross : 0));
    const comm = sum((r) => r.c.comm);
    const paxB2C = sum((r) => (r.c.isB2B ? 0 : r.c.pax));
    const paxB2B = sum((r) => (r.c.isB2B ? r.c.pax : 0));
    const seats = sum((r) => r.c.seats);
    const pax = paxB2C + paxB2B;
    const fx = n(dep.fx) || 0;
    const air = n(dep.air_block_total) > 0 ? n(dep.air_block_total) : seats * n(dep.air_cost);
    const landUsd = seats * n(dep.land_usd);
    const land = landUsd * fx;
    const ins = pax * n(dep.ins_cost);
    const cost = air + land + ins + n(dep.escort_cost) + n(dep.etc_cost);
    const sales = b2c + b2b;
    const net = sales - comm;
    const profit = net - cost;
    const recvB2C = sum((r) => (r.c.isB2B ? 0 : Math.max(0, r.c.recvLeft)));
    const recvB2B = sum((r) => (r.c.isB2B ? Math.max(0, r.c.recvLeft) : 0));
    const refundOwed = sum((r) => Math.max(0, -r.c.recvLeft));
    const commLeft = sum((r) => Math.max(0, r.c.commLeft));
    const airLeft = Math.max(0, air - n(dep.paid_air));
    const landLeftUsd = Math.max(0, landUsd - n(dep.paid_land_usd));
    return {
      rows, b2c, b2b, comm, sales, net, cost, profit, rate: sales ? (profit / sales) * 100 : 0,
      pax, paxB2C, paxB2B, seats, air, landUsd, land, ins, fx,
      recvB2C, recvB2B, refundOwed, commLeft, airLeft, landLeftUsd, supLeft: airLeft + landLeftUsd * fx
    };
  }

  // 취소 수수료
  const TERMS = {
    special: { label: '특별약관 (무안 전세기)', tiers: [[60, '출발 60일 전까지', 'perPax', 20000], [30, '59일 ~ 30일 전', 'deposit', 0], [20, '29일 ~ 20일 전', 'rate', 30], [10, '19일 ~ 10일 전', 'rate', 60], [1, '9일 ~ 1일 전', 'rate', 80], [0, '출발 당일', 'rate', 100]] },
    standard: { label: '표준약관', tiers: [[30, '출발 30일 전까지', 'rate', 0], [20, '29일 ~ 20일 전', 'rate', 10], [10, '19일 ~ 10일 전', 'rate', 15], [8, '9일 ~ 8일 전', 'rate', 20], [1, '7일 ~ 1일 전', 'rate', 30], [0, '출발 당일', 'rate', 50]] }
  };
  function cancelFee(term, days, total, pax, deposit) {
    const t = TERMS[term] || TERMS.special;
    const tier = t.tiers.find((x) => n(days) >= x[0]) || t.tiers[t.tiers.length - 1];
    const fee = tier[2] === 'perPax' ? tier[3] * n(pax) : tier[2] === 'deposit' ? n(deposit) * n(pax) : Math.round((n(total) * tier[3]) / 100);
    return { fee, tier, label: t.label };
  }
  function tierText(t) {
    return t[2] === 'perPax' ? '계약금 환불 (1인 취소수수료 ' + t[3].toLocaleString('ko-KR') + '원)' : t[2] === 'deposit' ? '계약금 환불 불가' : t[3] === 0 ? '계약금 전액 환급' : '여행요금의 ' + t[3] + '% 배상';
  }

  const won = (v) => (Math.round(n(v)) < 0 ? '-' : '') + Math.abs(Math.round(n(v))).toLocaleString('ko-KR') + '원';
  const usd = (v) => '$' + Math.round(n(v)).toLocaleString('en-US');
  const pct = (v) => (isFinite(v) ? Math.round(v * 10) / 10 : 0) + '%';
  function daysUntil(ymd) {
    if (!ymd) return null;
    const p = String(ymd).split('-').map(Number);
    const d = new Date(p[0], p[1] - 1, p[2]);
    const t = new Date(); t.setHours(0, 0, 0, 0);
    return Math.round((d - t) / 86400000);
  }

  window.SHCalc = { booking, departure, cancelFee, tierText, TERMS, won, usd, pct, daysUntil, n };
})();
