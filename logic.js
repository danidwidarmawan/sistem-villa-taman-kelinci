/* logic.js — Logika hitung murni Sistem Villa Taman Kelinci.
 *
 * File ini TIDAK menyentuh DOM, jaringan, atau storage, sehingga aman
 * di-require() di Node untuk pengujian. Di browser, API tersedia sebagai
 * objek global `VTKLogic`.
 *
 * Konvensi tanggal: string ISO 'YYYY-MM-DD' (tanggal lokal, tanpa jam).
 * Malam menginap: rentang [check-in, check-out) — malam terakhir adalah
 * sehari sebelum check-out. Periode peak memakai konvensi yang sama:
 * [start, end) — tanggal `end` adalah tanggal check-out (mis. Natal
 * 24–27 Des berarti malam peak 24, 25, 26 Des; malam 27 Des sudah bukan peak).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
  if (root) { root.VTKLogic = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var MONTHS_FULL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  var LEAD_SOURCES = ['WhatsApp', 'Instagram', 'Facebook', 'TikTok', 'Google/Maps', 'Referral', 'OTA/Lainnya'];
  var LEAD_STATUSES = ['Baru', 'Follow-up', 'Menunggu DP', 'Menang', 'Kalah'];
  var LOST_REASONS = ['Tanggal tidak tersedia', 'Harga', 'Kapasitas', 'Tidak merespons', 'Butuh early check-in tidak tersedia', 'Bentrok komitmen early check-in', 'Lainnya'];
  var RES_STATUSES = ['Permintaan', 'Menunggu DP', 'Terkonfirmasi', 'Check-in', 'Selesai', 'Dibatalkan'];
  var TX_TYPES = ['Masuk', 'Keluar'];
  var TX_CATEGORIES = ['Pembayaran Tamu', 'Pembayaran Extra Bed', 'Pendapatan Katering', 'Refund Tamu', 'Honor Juru Masak', 'Belanja Bahan Katering', 'Operasional', 'Housekeeping', 'Maintenance', 'Utilitas', 'Gaji / Jasa', 'Pemasaran', 'Perlengkapan', 'Lainnya'];
  var TX_METHODS = ['Transfer Bank', 'Tunai', 'QRIS', 'E-wallet', 'Lainnya'];
  var TX_VERIFY = ['Belum Dicek', 'Terverifikasi', 'Ditolak'];

  /* Kalender nasional Indonesia (v1.11.0): hari libur nasional + cuti
   * bersama 2026 & 2027 dari SKB 3 Menteri — 2026: SKB Menag 1497/2025,
   * Menaker 2/2025, MenPANRB 5/2025 (17 libur + 8 cuti); 2027: SKB
   * Menag 1205/2026, Menaker 3/2026, MenPANRB 2/2026 (18 libur + 8
   * cuti, diteken 15 Sep 2026). Hari raya Islam mengikuti SKB; tanggal
   * pastinya bisa bergeser ±1 hari mengikuti sidang isbat. Tahun
   * berikutnya ditambahkan saat SKB-nya terbit. */
  var HOLIDAYS = {
    '2026-01-01': { name: 'Tahun Baru Masehi', type: 'nasional' },
    '2026-01-16': { name: 'Isra Mikraj', type: 'nasional' },
    '2026-02-16': { name: 'Tahun Baru Imlek', type: 'cuti' },
    '2026-02-17': { name: 'Tahun Baru Imlek', type: 'nasional' },
    '2026-03-18': { name: 'Hari Suci Nyepi', type: 'cuti' },
    '2026-03-19': { name: 'Hari Suci Nyepi', type: 'nasional' },
    '2026-03-20': { name: 'Idulfitri', type: 'cuti' },
    '2026-03-21': { name: 'Idulfitri', type: 'nasional' },
    '2026-03-22': { name: 'Idulfitri', type: 'nasional' },
    '2026-03-23': { name: 'Idulfitri', type: 'cuti' },
    '2026-03-24': { name: 'Idulfitri', type: 'cuti' },
    '2026-04-03': { name: 'Wafat Yesus Kristus', type: 'nasional' },
    '2026-04-05': { name: 'Paskah', type: 'nasional' },
    '2026-05-01': { name: 'Hari Buruh Internasional', type: 'nasional' },
    '2026-05-14': { name: 'Kenaikan Yesus Kristus', type: 'nasional' },
    '2026-05-15': { name: 'Kenaikan Yesus Kristus', type: 'cuti' },
    '2026-05-27': { name: 'Iduladha', type: 'nasional' },
    '2026-05-28': { name: 'Iduladha', type: 'cuti' },
    '2026-05-31': { name: 'Hari Raya Waisak', type: 'nasional' },
    '2026-06-01': { name: 'Hari Lahir Pancasila', type: 'nasional' },
    '2026-06-16': { name: 'Tahun Baru Islam', type: 'nasional' },
    '2026-08-17': { name: 'Proklamasi Kemerdekaan', type: 'nasional' },
    '2026-08-25': { name: 'Maulid Nabi', type: 'nasional' },
    '2026-12-24': { name: 'Hari Raya Natal', type: 'cuti' },
    '2026-12-25': { name: 'Hari Raya Natal', type: 'nasional' },
    '2027-01-01': { name: 'Tahun Baru Masehi', type: 'nasional' },
    '2027-01-05': { name: 'Isra Mikraj', type: 'nasional' },
    '2027-02-05': { name: 'Tahun Baru Imlek', type: 'cuti' },
    '2027-02-06': { name: 'Tahun Baru Imlek', type: 'nasional' },
    '2027-03-08': { name: 'Hari Suci Nyepi', type: 'nasional' },
    '2027-03-09': { name: 'Idulfitri', type: 'cuti' },
    '2027-03-10': { name: 'Idulfitri', type: 'nasional' },
    '2027-03-11': { name: 'Idulfitri', type: 'nasional' },
    '2027-03-12': { name: 'Idulfitri', type: 'cuti' },
    '2027-03-15': { name: 'Idulfitri', type: 'cuti' },
    '2027-03-25': { name: 'Wafat Yesus Kristus', type: 'cuti' },
    '2027-03-26': { name: 'Wafat Yesus Kristus', type: 'nasional' },
    '2027-03-28': { name: 'Paskah', type: 'nasional' },
    '2027-05-01': { name: 'Hari Buruh Internasional', type: 'nasional' },
    '2027-05-06': { name: 'Kenaikan Yesus Kristus', type: 'nasional' },
    '2027-05-17': { name: 'Iduladha', type: 'nasional' },
    '2027-05-18': { name: 'Iduladha', type: 'cuti' },
    '2027-05-19': { name: 'Hari Raya Waisak', type: 'cuti' },
    '2027-05-20': { name: 'Hari Raya Waisak', type: 'nasional' },
    '2027-06-01': { name: 'Hari Lahir Pancasila', type: 'nasional' },
    '2027-06-06': { name: 'Tahun Baru Islam', type: 'nasional' },
    '2027-08-15': { name: 'Maulid Nabi', type: 'nasional' },
    '2027-08-17': { name: 'Proklamasi Kemerdekaan', type: 'nasional' },
    '2027-12-24': { name: 'Hari Raya Natal', type: 'cuti' },
    '2027-12-25': { name: 'Hari Raya Natal', type: 'nasional' },
    '2027-12-26': { name: 'Isra Mikraj', type: 'nasional' }
  };
  function holidayFor(iso) { return HOLIDAYS[iso] || null; }

  /* Rekening (Fase 2): pembayaran villa dan pembayaran katering/extra bed
   * masuk rekening berbeda. Kunci stabil 'villa' | 'katering'; label tampil
   * bisa diedit di settings.accountLabels. */
  var ACCOUNT_KEYS = ['villa', 'katering'];
  var DEFAULT_ACCOUNT_LABELS = { villa: 'Rekening Villa', katering: 'Rekening Katering & Extra Bed' };
  /* Kategori yang rekeningnya otomatis 'katering'. Honor juru masak TIDAK
   * di sini: keputusan pemilik (2026-11-13) honor Irma/Nyai dibayar dari
   * Rekening Villa, sedangkan belanja bahan dari Rekening Katering. */
  var CATERING_ACCOUNT_CATEGORIES = ['Pendapatan Katering', 'Pembayaran Extra Bed', 'Belanja Bahan Katering'];

  var CATERING_MEALS = ['1x', '2x', 'Full'];
  var MNT_STATUSES = ['Dilaporkan', 'Dikerjakan', 'Selesai'];
  var INV_CONDITIONS = ['Baik', 'Perlu Perbaikan', 'Rusak'];
  var CK_STATUSES = ['Dipesan', 'Disiapkan', 'Selesai', 'Dibatalkan'];

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function pad3(n) { return (n < 10 ? '00' : n < 100 ? '0' : '') + n; }

  function isISODate(s) {
    return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && parseISO(s) !== null;
  }

  /* 'YYYY-MM-DD' -> Date lokal tengah malam, atau null bila tidak valid. */
  function parseISO(s) {
    if (typeof s !== 'string') { return null; }
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) { return null; }
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    if (d.getFullYear() !== +m[1] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) { return null; }
    return d;
  }

  function toISODate(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function todayISO() { return toISODate(new Date()); }

  function addDaysISO(iso, n) {
    var d = parseISO(iso);
    if (!d) { return ''; }
    d.setDate(d.getDate() + n);
    return toISODate(d);
  }

  /* Selisih hari: b - a (bisa negatif). */
  function diffDays(aISO, bISO) {
    var a = parseISO(aISO);
    var b = parseISO(bISO);
    if (!a || !b) { return NaN; }
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  function monthKeyOf(iso) {
    return typeof iso === 'string' ? iso.slice(0, 7) : '';
  }

  function currentMonthKey() { return todayISO().slice(0, 7); }

  function daysInMonth(year, month0) {
    return new Date(year, month0 + 1, 0).getDate();
  }

  function monthLabel(monthKey) {
    var y = +monthKey.slice(0, 4);
    var m = +monthKey.slice(5, 7) - 1;
    if (!y || m < 0 || m > 11) { return monthKey; }
    return MONTHS_FULL[m] + ' ' + y;
  }

  function fmtDate(iso) {
    var d = parseISO(iso);
    if (!d) { return '—'; }
    return d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()] + ' ' + d.getFullYear();
  }

  /* Tanggal lengkap ("21 November 2026") — dipakai kwitansi agar sama
   * dengan format Excel ("DP Villa tanggal 20 - 21 Desember 2025"). */
  function fmtDateFull(iso) {
    var d = parseISO(iso);
    if (!d) { return '—'; }
    return d.getDate() + ' ' + MONTHS_FULL[d.getMonth()] + ' ' + d.getFullYear();
  }

  function fmtDateTime(isoDT) {
    if (typeof isoDT !== 'string' || !isoDT) { return '—'; }
    var datePart = isoDT.slice(0, 10);
    var timePart = isoDT.slice(11, 16);
    var base = fmtDate(datePart);
    return timePart ? base + ', ' + timePart.replace(':', '.') : base;
  }

  /* Format jam-menit sinkron: '12 Nov 16.30'. */
  function fmtSyncTime(dateObj) {
    if (!(dateObj instanceof Date) || isNaN(dateObj.getTime())) { return '—'; }
    return dateObj.getDate() + ' ' + MONTHS_SHORT[dateObj.getMonth()] + ' ' +
      pad2(dateObj.getHours()) + '.' + pad2(dateObj.getMinutes());
  }

  function fmtRp(n) {
    if (n === null || n === undefined || isNaN(+n)) { return 'Rp 0'; }
    var v = Math.round(+n);
    var neg = v < 0;
    var s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '-Rp ' : 'Rp ') + s;
  }

  function fmtNum(n) {
    if (n === null || n === undefined || isNaN(+n)) { return '0'; }
    return String(Math.round(+n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function fmtPct(x, digits) {
    if (x === null || x === undefined || isNaN(+x)) { return '0%'; }
    var s = (+x).toFixed(digits === undefined ? 1 : digits);
    return s.replace('.', ',') + '%';
  }

  /* Satu desimal, koma desimal Indonesia, tanpa ',0' di belakang. */
  function trimDec(x) {
    return x.toFixed(1).replace('.', ',').replace(/,0$/, '');
  }

  /* Format Rp singkat untuk label chart: 'Rp 7,5jt', 'Rp 500rb', 'Rp 1,5M'. */
  function fmtRpShort(n) {
    if (n === null || n === undefined || isNaN(+n)) { return 'Rp 0'; }
    var v = Math.round(+n);
    var neg = v < 0;
    var a = Math.abs(v);
    var out;
    if (a >= 1000000000) { out = trimDec(a / 1000000000) + 'M'; }
    else if (a >= 1000000) { out = trimDec(a / 1000000) + 'jt'; }
    else if (a >= 1000) { out = trimDec(a / 1000) + 'rb'; }
    else { out = fmtNum(a); }
    return (neg ? '-Rp ' : 'Rp ') + out;
  }

  /* ---------------- Tarif ---------------- */

  function peakForNight(iso, settings) {
    var peaks = (settings && settings.peak) || [];
    for (var i = 0; i < peaks.length; i++) {
      var p = peaks[i];
      if (p && p.start && p.end && iso >= p.start && iso < p.end) { return p; }
    }
    return null;
  }

  var DEFAULT_TARIFFS_2027 = [
    { minPax: 15, maxPax: 20, weekday: 3000000, friday: 5500000, saturday: 5500000 },
    { minPax: 21, maxPax: 40, weekday: 4000000, friday: 8000000, saturday: 8000000 },
    { minPax: 41, maxPax: 60, weekday: 4750000, friday: 9250000, saturday: 9250000 },
    { minPax: 61, maxPax: 80, weekday: 5750000, friday: 11000000, saturday: 11000000 }
  ];

  function tariffs2027(settings) {
    var list = settings && settings.tariffs2027;
    var source = Array.isArray(list) && list.length ? list : DEFAULT_TARIFFS_2027;
    /* Jumat memakai tarif weekend yang sama dengan Sabtu, termasuk bila
     * data lama masih menyimpan tarif Jumat terpisah. */
    return source.map(function (tier) {
      return {
        minPax: tier.minPax,
        maxPax: tier.maxPax,
        weekday: tier.weekday,
        friday: tier.saturday,
        saturday: tier.saturday
      };
    });
  }

  function tariffTier2027(settings, pax) {
    var n = parseInt(pax, 10) || 40; /* tanpa pax: kapasitas ideal */
    var list = tariffs2027(settings);
    for (var i = 0; i < list.length; i++) {
      if (n <= (+list[i].maxPax || 0)) { return list[i]; }
    }
    return list[list.length - 1];
  }

  /* Tarif satu malam pada tanggal `iso` (peak > tarif berlaku).
   * Mulai 1 Jan 2027: satu paket 12 kamar, tarif menurut tier jumlah tamu
   * dan hari (Minggu-Kamis/Jumat-Sabtu). Sebelumnya tarif 2026 tetap. */
  function nightRate(iso, settings, pax, checkinTime) {
    var t = (settings && settings.tariffs) || {};
    var peak = peakForNight(iso, settings);
    if (peak) { return +peak.rate || 0; }
    var d = parseISO(iso);
    if (!d) { return 0; }
    if (iso >= '2027-01-01') {
      var tier = tariffTier2027(settings, pax);
      if (d.getDay() === 6) { return +tier.saturday || 0; }
      if (d.getDay() === 5) { return +tier.friday || 0; }
      /* Check-in Minggu sebelum 14.00 memakai tarif weekend; mulai 14.00
       * memakai tarif Minggu-Kamis. Jam hanya diteruskan untuk malam pertama. */
      if (d.getDay() === 0 && checkinTime && checkinTime < '14:00') { return +tier.saturday || 0; }
      return +tier.weekday || 0;
    }
    var weekend = (settings && settings.weekendNights) || [5, 6];
    var isWeekend = weekend.indexOf(d.getDay()) !== -1 ||
      (d.getDay() === 0 && checkinTime && checkinTime < '14:00');
    if (isWeekend) {
      if (d.getFullYear() < 2026 && t.weekendPre2026) { return +t.weekendPre2026 || 0; }
      return +t.weekend2026 || 0;
    }
    return +t.weekday2026 || 0;
  }

  /* Saran tarif/malam = rata-rata tarif seluruh malam, dibulatkan ke ribuan
   * terdekat — input tarif di form memakai step 1000, jadi saran pecahan
   * (mis. 6.833.333 untuk campuran weekend/weekday) ditolak browser dan
   * menghambat penyimpanan. Selisih pembulatan maks Rp500/malam. */
  function suggestedRate(checkin, checkout, settings, pax, checkinTime) {
    var n = nightsBetween(checkin, checkout);
    if (!n || n <= 0) { return null; }
    var sum = 0;
    for (var i = 0; i < n; i++) {
      sum += nightRate(addDaysISO(checkin, i), settings, pax, i === 0 ? checkinTime : '');
    }
    return Math.round(sum / n / 1000) * 1000;
  }

  function nightsBetween(checkin, checkout) {
    var n = diffDays(checkin, checkout);
    return isNaN(n) ? 0 : Math.max(0, n);
  }

  /* Jika ada malam peak dalam rentang tapi jumlah malam < min malam peak
   * tersebut, kembalikan { peak, nights, minNights }; jika tidak, null. */
  function peakMinNightsWarning(checkin, checkout, settings) {
    var n = nightsBetween(checkin, checkout);
    if (!n || n <= 0) { return null; }
    var peaks = (settings && settings.peak) || [];
    for (var i = 0; i < n; i++) {
      var p = peakForNight(addDaysISO(checkin, i), settings);
      if (p && n < (+p.minNights || 1)) {
  return { peak: p, nights: n, minNights: +p.minNights || 1 };
      }
    }
    return null;
  }

  /* Jumlah hari sebelum check-in dari string kebijakan, mis. 'H-3' -> 3. */
  function deadlineDays(settings) {
    var s = (settings && settings.paymentDeadline) || 'H-3';
    var m = /H-(\d+)/.exec(s);
    return m ? +m[1] : 3;
  }

  /* ---------------- Reservasi ---------------- */

  /* Terbayar = Pembayaran Tamu + Pembayaran Extra Bed terverifikasi
   * − Refund Tamu terverifikasi. (Biaya extra bed masuk ke total booking
   * lewat extraCost, jadi pembayarannya ikut menghitung terbayar.) */
  function paidForBooking(bookingId, transactions) {
    if (!bookingId) { return 0; }
    var paid = 0;
    (transactions || []).forEach(function (tx) {
      if (tx.bookingId !== bookingId || tx.verifyStatus !== 'Terverifikasi') { return; }
      if (tx.type === 'Masuk' && (tx.category === 'Pembayaran Tamu' || tx.category === 'Pembayaran Extra Bed')) { paid += +tx.amount || 0; }
      if (tx.type === 'Keluar' && tx.category === 'Refund Tamu') { paid -= +tx.amount || 0; }
    });
    return paid;
  }

  function reservationCalc(res, transactions, settings) {
    var nights = nightsBetween(res.checkin, res.checkout);
    var rate = +res.ratePerNight || 0;
    var extra = +res.extraCost || 0;
    var disc = +res.discount || 0;
    var total = Math.max(0, nights * rate + extra - disc);
    var paid = paidForBooking(res.id, transactions);
    var remaining = Math.max(0, total - paid);
    var payStatus;
    if (total === 0) { payStatus = 'Belum dihitung'; }
    else if (paid <= 0) { payStatus = 'Belum Bayar'; }
    else if (paid < total) { payStatus = 'Sebagian'; }
    else { payStatus = 'Lunas'; }
    var dpPct = settings && typeof settings.dpPct === 'number' ? settings.dpPct : 0.3;
    return {
      nights: nights,
      total: total,
      paid: paid,
      remaining: remaining,
      payStatus: payStatus,
      /* DP: ATURAN PEMILIK — hanya dari biaya MENGINAP (malam × tarif).
       * Extra bed, kamar VIP, dan diskon TIDAK masuk perhitungan DP
       * (2026-11-13). Besaran DP 30% (keputusan pemilik 2026-11-14;
       * sebelumnya 50%). */
      dpAmount: Math.round(nights * rate * dpPct),
      dueDate: res.checkin ? addDaysISO(res.checkin, -deadlineDays(settings)) : ''
    };
  }

  /* Rincian biaya tambahan reservasi: { extraBedCost, vipCost, total, nights }.
   *
   * KEPUTUSAN PEMILIK (2026-11-13, mengunci rumus): extra bed Rp50.000 per bed
   * PER MENGINAP — sekali bayar, BUKAN per malam. Jadi extraBedCost TIDAK
   * dikalikan jumlah malam. Kamar VIP tetap PER MALAM (tarif vipWithVilla,
   * 850rb/malam bila sewa villa — aturan lama).
   *
   * `res` bisa objek reservasi tersimpan atau nilai form (checkin/checkout/
   * vipRooms/extraBeds). Komponen yang sudah tersimpan di reservasi
   * (extraBedCost/vipCost) diutamakan bila ada; bila tidak ada (reservasi lama
   * atau nilai form), dihitung dari jumlah — fallback untuk data lama.
   * Komponen ini TIDAK mengubah total reservasi (total tetap memakai
   * extraCost); dipakai untuk tampilan dan pemisahan rekening extra bed. */
  function extraCostBreakdown(res, settings) {
    var r = res || {};
    var nights = nightsBetween(r.checkin, r.checkout);
    if (typeof r.extraBedCost === 'number' && typeof r.vipCost === 'number') {
      return { extraBedCost: r.extraBedCost, vipCost: r.vipCost, total: r.extraBedCost + r.vipCost, nights: nights };
    }
    if (r.checkin && r.checkin >= '2027-01-01') {
      return { extraBedCost: 0, vipCost: 0, total: 0, nights: nights };
    }
    var t = (settings && settings.tariffs) || {};
    var beds = Math.max(0, parseInt(r.extraBeds, 10) || 0);
    var vip = Math.max(0, parseInt(r.vipRooms, 10) || 0);
    var extraBedCost = beds * (+t.extraBed || 0); /* per menginap — tanpa × malam */
    var vipCost = vip * (+t.vipWithVilla || 0) * nights; /* VIP per malam */
    return { extraBedCost: extraBedCost, vipCost: vipCost, total: extraBedCost + vipCost, nights: nights };
  }

  /* Reservasi aktif pertama yang rentangnya tumpang tindih, atau null. */
  function findOverlap(reservations, checkin, checkout, excludeId) {
    if (!isISODate(checkin) || !isISODate(checkout) || checkout <= checkin) { return null; }
    var list = reservations || [];
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.id === excludeId || r.status === 'Dibatalkan') { continue; }
      if (!isISODate(r.checkin) || !isISODate(r.checkout)) { continue; }
      if (checkin < r.checkout && checkout > r.checkin) { return r; }
    }
    return null;
  }

  /* ---------------- Early check-in & turnover ----------------
   * Fakta lapangan pemilik (13 Nov 2026): tamu weekend umumnya Sabtu ke
   * Minggu; karena sistem one way Puncak, tamu Sabtu sering early check-in
   * jam 7 pagi — jadi Jumat malam tidak bisa dijual bila Sabtu sudah
   * terbooking dengan early check-in (tamu Jumat baru check-out jam 12).
   * Aturan di bawah ini UMUM (bukan khusus Jumat): berlaku untuk pasangan
   * malam berurutan mana pun. Definisi HARGA weekend tidak berubah. */

  /* 'HH:MM' -> 'HH.MM' untuk tampilan; '' bila tidak valid/kosong. */
  function fmtTimeHM(t) {
    if (typeof t !== 'string' || !/^\d{2}:\d{2}$/.test(t)) { return ''; }
    return t.replace(':', '.');
  }

  /* Jam check-in standar: pengaturan bila ada, else usulan 14:00. */
  function standardCheckinTime(settings) {
    var s = settings || {};
    var t = s.checkinTime || s.checkinTimeProposal || '14:00';
    return /^\d{2}:\d{2}$/.test(t) ? t : '14:00';
  }

  /* Apakah reservasi ini minta early check-in? Ya bila flag promo 'Ya',
   * atau jam check-in yang disepakati lebih awal dari jam standar.
   * Data lama tanpa kedua field dianggap TANPA early check-in. */
  function wantsEarlyCheckin(res, settings) {
    var r = res || {};
    if (r.promoEarlyCheckin === 'Ya') { return true; }
    var t = typeof r.agreedCheckinTime === 'string' ? r.agreedCheckinTime.trim() : '';
    if (!/^\d{2}:\d{2}$/.test(t)) { return false; }
    return t < standardCheckinTime(settings);
  }

  /* Bentrok turnover untuk booking (checkin, checkout) yang sedang diisi:
   * - KERAS (hard), arah 'checkin': check-in saya = hari check-out booking
   *   aktif lain DAN saya minta early check-in (mereka baru keluar 12.00,
   *   saya mau masuk 07.00).
   * - KERAS (hard), arah 'checkout': check-out saya = hari check-in booking
   *   aktif lain DAN booking itu minta early check-in.
   * - RINGAN (soft): turnover hari yang sama tanpa early check-in di pihak
   *   yang datang — housekeeping hanya punya 12.00-14.00.
   * Mengembalikan { hard: {reservation, direction} | null,
   *                 soft: {reservation, direction} | null }. */
  function turnoverConflict(reservations, checkin, checkout, excludeId, wantsEarly, settings) {
    var out = { hard: null, soft: null };
    if (!isISODate(checkin) || !isISODate(checkout) || checkout <= checkin) { return out; }
    var list = reservations || [];
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (!r || r.id === excludeId || r.status === 'Dibatalkan') { continue; }
      if (!isISODate(r.checkin) || !isISODate(r.checkout)) { continue; }
      if (r.checkout === checkin) {
        /* Saya tiba di hari mereka pulang. */
        if (wantsEarly) { if (!out.hard) { out.hard = { reservation: r, direction: 'checkin' }; } }
        else if (!out.soft) { out.soft = { reservation: r, direction: 'checkin' }; }
      }
      if (r.checkin === checkout) {
        /* Saya pulang di hari mereka tiba. */
        if (wantsEarlyCheckin(r, settings)) { if (!out.hard) { out.hard = { reservation: r, direction: 'checkout' }; } }
        else if (!out.soft) { out.soft = { reservation: r, direction: 'checkout' }; }
      }
    }
    return out;
  }

  /* Info bila malam `dateISO` TERBLOKIR: ada booking aktif yang check-in
   * keesokan harinya dengan early check-in (tamu datang pagi, jadi malam
   * sebelumnya tidak bisa dijual). Mengembalikan
   * { reservation, checkinTime } atau null bila tidak terblokir. */
  function blockedNightInfo(reservations, dateISO, settings) {
    if (!isISODate(dateISO)) { return null; }
    var next = addDaysISO(dateISO, 1);
    var list = reservations || [];
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (!r || r.status === 'Dibatalkan') { continue; }
      if (r.checkin === next && wantsEarlyCheckin(r, settings)) {
        return { reservation: r, checkinTime: typeof r.agreedCheckinTime === 'string' ? r.agreedCheckinTime : '' };
      }
    }
    return null;
  }

  /* Alasan manusiawi untuk malam terblokir, mis.
   * "Sabtu, 15 Nov 2026 — Tamu B early check-in 07.00". */
  function blockedNightReason(info) {
    if (!info || !info.reservation) { return ''; }
    var r = info.reservation;
    var d = parseISO(r.checkin);
    var day = d ? DAYS_ID[d.getDay()] + ', ' : '';
    var time = fmtTimeHM(info.checkinTime);
    return day + fmtDate(r.checkin) + ' — ' + (r.guestName || r.id || 'Tamu') +
      ' early check-in' + (time ? ' ' + time : '');
  }

  /* 'ok' | 'ideal' (di atas kapasitas ideal) | 'max' (melebihi maksimum). */
  function capacityLevel(pax, settings) {
    var cap = (settings && settings.capacity) || {};
    var ideal = +cap.idealPax || 30;
    var max = +cap.maxPax || 80;
    if (pax > max) { return 'max'; }
    if (pax > ideal) { return 'ideal'; }
    return 'ok';
  }

  /* Riwayat tamu (v1.25.0): kelompokkan reservasi per nama tamu.
   * Tamu dikenali dari NAMA (huruf kecil, spasi dirapikan) — reservasi
   * tidak menyimpan nomor telepon, jadi nama adalah satu-satunya kunci;
   * ejaan nama yang berbeda dihitung sebagai tamu berbeda. Hanya
   * reservasi 'Selesai' yang dihitung sebagai menginap; tamu yang baru
   * booking tapi belum menginap tidak muncul di daftar. Spend = jumlah
   * TOTAL reservasi Selesai (nilai booking), BUKAN pembayaran
   * terverifikasi — pelunasan booking lama tidak tercatat lengkap,
   * jadi pembayaran akan meremehkan spend. Mengembalikan array tamu
   * terurut spend terbanyak dulu (lalu jumlah menginap, lalu nama):
   * { key, name, stays, nights, spend, firstStay, lastStay,
   *   reservations } — reservations = SEMUA reservasi tamu itu
   * (termasuk yang akan datang), terurut check-in terbaru dulu. */
  function guestStats(data) {
    var d = data || {};
    var txs = d.transactions || [];
    var byKey = {};
    (d.reservations || []).forEach(function (r) {
      if (!r || r.status === 'Dibatalkan') { return; }
      var name = (r.guestName || '').trim();
      if (!name) { return; }
      var key = name.toLowerCase().replace(/\s+/g, ' ');
      if (!byKey[key]) {
        byKey[key] = { key: key, name: name, stays: 0, nights: 0, spend: 0, firstStay: null, lastStay: null, reservations: [] };
      }
      var g = byKey[key];
      g.reservations.push(r);
      if (r.status === 'Selesai') {
        var calc = reservationCalc(r, txs, d.settings);
        g.stays++;
        g.nights += calc.nights;
        g.spend += calc.total;
        if (isISODate(r.checkin)) {
          if (!g.firstStay || r.checkin < g.firstStay) { g.firstStay = r.checkin; }
          if (!g.lastStay || r.checkin > g.lastStay) { g.lastStay = r.checkin; }
        }
      }
    });
    return Object.keys(byKey).map(function (k) { return byKey[k]; }).filter(function (g) {
      return g.stays > 0;
    }).map(function (g) {
      g.reservations.sort(function (a, b) { return (b.checkin || '') < (a.checkin || '') ? -1 : 1; });
      return g;
    }).sort(function (a, b) {
      if (b.spend !== a.spend) { return b.spend - a.spend; }
      if (b.stays !== a.stays) { return b.stays - a.stays; }
      return a.name < b.name ? -1 : 1;
    });
  }

  /* Donut spend tamu (v1.27.0): N teratas + irisan "Lainnya" dari sisanya.
   * `guests` = hasil guestStats (sudah terurut spend terbanyak dulu).
   * Mengembalikan [{ label, value }] untuk VTKCharts.donutChart —
   * label tamu membawa jumlah menginap ("Budi Santoso (2x)") agar
   * sinyal loyalitas tetap terlihat di legenda donut. */
  function guestDonutItems(guests, topN) {
    var list = guests || [];
    var n = topN || 3;
    var top = list.slice(0, n).map(function (g) {
      return { label: g.name + ' (' + g.stays + 'x)', value: g.spend };
    });
    if (list.length > n) {
      var rest = list.slice(n);
      var restSpend = rest.reduce(function (a, g) { return a + g.spend; }, 0);
      top.push({ label: 'Lainnya (' + rest.length + ' tamu)', value: restSpend });
    }
    return top;
  }

  /* ---------------- ID ---------------- */

  /* ID berikutnya format XX-YYYYMM-NNN, dari nomor terbesar di bulan itu + 1. */
  function nextId(prefix, items, dateISO) {
    var yyyymm = (typeof dateISO === 'string' ? dateISO.slice(0, 7) : '').replace('-', '');
    if (!/^\d{6}$/.test(yyyymm)) { yyyymm = currentMonthKey().replace('-', ''); }
    var max = 0;
    (items || []).forEach(function (it) {
      if (!it || typeof it.id !== 'string') { return; }
      var m = new RegExp('^' + prefix + '-' + yyyymm + '-(\\d+)$').exec(it.id);
      if (m) { max = Math.max(max, +m[1]); }
    });
    return prefix + '-' + yyyymm + '-' + pad3(max + 1);
  }

  /* ---------------- Biaya tetap & titik impas ---------------- */

  function fixedMonthlyCost(operationalCosts) {
    var oc = operationalCosts || {};
    var groups = [
      { label: 'Gaji karyawan', items: oc.salaries || [] },
      { label: 'Listrik & air', items: oc.utilities || [] },
      { label: 'Biaya tetap lain', items: oc.fixedOther || [] },
      { label: 'Estimasi maintenance', items: oc.maintenanceEstimates || [] }
    ];
    var total = 0;
    groups.forEach(function (g) {
      g.total = g.items.reduce(function (s, it) { return s + (+it.amount || 0); }, 0);
      total += g.total;
    });
    return { total: total, groups: groups };
  }

  function breakevenNights(totalFixed, settings) {
    var t = (settings && settings.tariffs) || {};
    var wd = +t.weekday2026 || 0;
    var we = +t.weekend2026 || 0;
    return {
      weekday: wd > 0 ? Math.ceil(totalFixed / wd) : null,
      weekend: we > 0 ? Math.ceil(totalFixed / we) : null
    };
  }

  /* ---------------- Kalender ---------------- */

  /* Sel kalender satu bulan (Senin sebagai hari pertama), termasuk hari
   * bulan tetangga untuk melengkapi grid. Setiap sel membawa reservasi
   * aktif yang mencakup hari itu. */
  function calendarCells(data, year, month0, today) {
    var first = new Date(year, month0, 1);
    var lead = (first.getDay() + 6) % 7; /* Senin = 0 */
    var dim = daysInMonth(year, month0);
    var totalCells = Math.ceil((lead + dim) / 7) * 7;
    var startDate = new Date(year, month0, 1 - lead);
    var active = (data.reservations || []).filter(function (r) { return r.status !== 'Dibatalkan'; });
    var cells = [];
    for (var i = 0; i < totalCells; i++) {
      var d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
      var iso = toISODate(d);
      var inMonth = d.getMonth() === month0;
      var res = active.filter(function (r) {
        return isISODate(r.checkin) && isISODate(r.checkout) && iso >= r.checkin && iso < r.checkout;
      });
      /* Gaya kalender hotel (v1.10.0): tiap sel juga tahu siapa yang check-in
       * dan check-out pada hari itu — tanggal check-out tampil sebagai hari
       * kepulangan tamu, bukan hari kosong tanpa keterangan. */
      var checkins = active.filter(function (r) { return isISODate(r.checkin) && r.checkin === iso; });
      var checkouts = active.filter(function (r) { return isISODate(r.checkout) && r.checkout === iso; });
      var pax = res.reduce(function (s, r) { return s + (+r.pax || 0); }, 0);
      /* Malam kosong yang terblokir: besok ada booking early check-in. */
      var blocked = res.length ? null : blockedNightInfo(data.reservations, iso, data.settings);
      cells.push({
        dateISO: iso,
        day: d.getDate(),
        inMonth: inMonth,
        isToday: iso === today,
        isWeekend: ((data.settings && data.settings.weekendNights) || [5, 6]).indexOf(d.getDay()) !== -1,
        peak: peakForNight(iso, data.settings),
        holiday: holidayFor(iso),
        reservations: res,
        checkins: checkins,
        checkouts: checkouts,
        pax: pax,
        capacity: capacityLevel(pax, data.settings),
        blocked: blocked ? { reservation: blocked.reservation, checkinTime: blocked.checkinTime, reason: blockedNightReason(blocked) } : null
      });
    }
    return cells;
  }

  /* Reservasi aktif yang menginap pada malam tanggal iso (checkin <= iso <
   * checkout) — definisi yang sama dengan sel "terisi" di kalender.
   * Dipakai klik hari terisi di kalender (v1.46.0) dan filter tanggal
   * di Daftar Reservasi. Hari check-out BUKAN malam menginap: tamu yang
   * check-out pada iso tidak termasuk. */
  function reservationsOnDate(data, iso) {
    if (!isISODate(iso)) { return []; }
    return (data.reservations || []).filter(function (r) {
      return r.status !== 'Dibatalkan' && isISODate(r.checkin) && isISODate(r.checkout) &&
        iso >= r.checkin && iso < r.checkout;
    });
  }

  /* ---------------- Sinkron Google Calendar (v1.47.0, satu arah) ---------------- */

  /* Nama kalender booking di akun Google villa — dicari di daftar
   * kalender akun saat sinkron. */
  var GCAL_CALENDAR_NAME = 'JADWAL BOOKING VILLA';

  function normGuestName(name) {
    return String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  /* Angka rupiah dari teks bebas: "2,5jt" -> 2500000, "2.500.000" ->
   * 2500000, "500rb" -> 500000. Sufiks jt/juta dan rb/ribu memakai koma
   * sebagai desimal; tanpa sufiks, titik/koma dianggap pemisah ribuan. */
  function parseRupiahAmount(numStr, suffix) {
    var s = String(numStr || '').trim();
    if (!s) { return 0; }
    var suf = String(suffix || '').toLowerCase();
    if (suf === 'jt' || suf === 'juta' || suf === 'rb' || suf === 'ribu') {
      var v = parseFloat(s.replace(',', '.'));
      if (isNaN(v)) { return 0; }
      return Math.round(v * (suf === 'jt' || suf === 'juta' ? 1000000 : 1000));
    }
    var n = parseInt(s.replace(/[.,\s]/g, ''), 10);
    return isNaN(n) ? 0 : n;
  }

  /* Jumlah tamu dari teks bebas: "Jumlah tamu: 50", "50 pax",
   * "Sekitar 30 orang". 0 bila tidak disebut. */
  function parsePaxText(text) {
    var t = text || '';
    var m = /(\d{1,3})\s*(?:pax|orang|peserta)/i.exec(t);
    if (!m) { m = /(?:jumlah\s*tamu|jml\s*tamu|tamu)\s*:?\s*(\d{1,3})/i.exec(t); }
    if (!m) { return 0; }
    var n = parseInt(m[1], 10);
    return (isNaN(n) || n > 200) ? 0 : n;
  }

  /* Jam kedatangan dari teks bebas: "ETA 08.00", "early check-in
   * 07:00", "jam 7 pagi". '' bila tidak disebut. */
  function parseEtaText(text) {
    var t = text || '';
    var m = /(?:ETA|early\s*check[\s-]*in|check[\s-]*in|tiba|datang|jam)\s*:?\s*(\d{1,2})[.:](\d{2})/i.exec(t);
    if (m) {
      var h = parseInt(m[1], 10);
      var min = parseInt(m[2], 10);
      if (h >= 0 && h <= 23 && min >= 0 && min <= 59) {
        return pad2(h) + ':' + pad2(min);
      }
      return '';
    }
    var pagi = /jam\s*(\d{1,2})\s*pagi/i.exec(t);
    if (pagi) {
      var hp = parseInt(pagi[1], 10);
      if (hp >= 1 && hp <= 11) { return pad2(hp) + ':00'; }
    }
    return '';
  }

  /* Nomor WA/HP Indonesia dari teks bebas ("085155179899",
   * "+62 815-5179-8899"). '' bila tidak ada. */
  function parseWaText(text) {
    var m = /(\+62[\d\s-]{9,14}|08[\d\s-]{8,12})/.exec(text || '');
    if (!m) { return ''; }
    var num = m[1].replace(/[\s-]/g, '');
    var digits = num.replace(/\D/g, '');
    if (num.charAt(0) === '+') {
      return (digits.length >= 11 && digits.length <= 14) ? num : '';
    }
    return (digits.length >= 10 && digits.length <= 13) ? num : '';
  }

  /* Satu event Google Calendar -> { reservation, dp }, atau null bila
   * event itu bukan menginap (dibatalkan, tanpa nama, atau 0 malam).
   * Event seharian memakai start.date/end.date (end eksklusif, sama
   * seperti konvensi reservasi); event berjam memakai tanggal dari
   * start/end.dateTime. Reservation belum punya id (diisi saat impor).
   * Pemetaan yang sama dengan impor satu-kali 13 Nov 2026: booking
   * lama -> 'Selesai', akan datang -> 'Menunggu DP', sumber WhatsApp. */
  function parseGcalEvent(ev, settings, todayISO) {
    if (!ev || typeof ev !== 'object' || ev.status === 'cancelled') { return null; }
    var guestName = (ev.summary || '').trim();
    if (!guestName) { return null; }
    var start = ev.start || {};
    var end = ev.end || {};
    var checkin = start.date || (start.dateTime || '').slice(0, 10);
    var checkout = end.date || (end.dateTime || '').slice(0, 10);
    if (!isISODate(checkin)) { return null; }
    if (!isISODate(checkout)) { checkout = addDaysISO(checkin, 1); }
    if (checkout <= checkin) { return null; }
    var desc = (ev.description || '').trim();
    var pax = parsePaxText(desc) || parsePaxText(guestName);
    var eta = parseEtaText(desc);
    var rate = suggestedRate(checkin, checkout, settings, pax, eta);
    if (rate === null) { return null; }
    var checkinTime = (settings && settings.checkinTime) || '14:00';
    var early = (eta !== '' && eta < checkinTime) || /early\s*check[\s-]*in/i.test(desc);
    var dpMatch = /\bDP\s*(?:Rp\.?\s*)?([\d.,]+)\s*(jt|juta|rb|ribu)?/i.exec(desc);
    var dp = dpMatch ? parseRupiahAmount(dpMatch[1], dpMatch[2]) : 0;
    var bookingDate = (ev.created || '').slice(0, 10);
    if (!isISODate(bookingDate)) { bookingDate = todayISO; }
    var note = 'Diimpor dari Google Calendar (JADWAL BOOKING VILLA).' +
      (desc ? ' Catatan kalender: ' + desc.slice(0, 300) : '') +
      (pax === 0 ? ' Jumlah tamu tidak tercatat di kalender.' : '');
    return {
      reservation: {
        bookingDate: bookingDate,
        checkin: checkin,
        checkout: checkout,
        guestName: guestName,
        wa: parseWaText(desc),
        pax: pax,
        vipRooms: 0,
        extraBeds: 0,
        source: 'WhatsApp',
        status: checkout <= todayISO ? 'Selesai' : 'Menunggu DP',
        ratePerNight: rate,
        extraCost: 0,
        discount: 0,
        leadId: '',
        specialRequest: '',
        internalNote: note,
        promoEarlyCheckin: early ? 'Ya' : 'Tidak',
        agreedCheckinTime: eta,
        h1Confirmation: '',
        h1EmptyVerified: 'Belum',
        promoHelped: 'Tidak Ditanya',
        promoDirectCost: 0,
        googleEventId: ev.id || ''
      },
      dp: dp
    };
  }

  /* Cocokkan daftar event kalender dengan reservasi yang sudah ada.
   * "Sudah ada" bila googleEventId cocok ATAU nama tamu + tanggal
   * check-in cocok (check-out tidak dipakai: event kalender lama
   * mencakup 2 hari sementara reservasi dikoreksi jadi 1 malam).
   * Mengembalikan { matches, skipped } — matches diurutkan check-in;
   * tiap match: { eventId, reservation, dp, status ('baru' /
   * 'sudah-ada'), existingId, existingCheckout, checkoutDiffers }. */
  function matchGcalEvents(events, data, todayISO) {
    var reservations = (data && data.reservations) || [];
    var settings = (data && data.settings) || {};
    var byEventId = {};
    var byNameDate = {};
    reservations.forEach(function (r) {
      if (r.googleEventId) { byEventId[r.googleEventId] = r; }
      if (r.guestName && r.checkin) {
        var key = normGuestName(r.guestName) + '|' + r.checkin;
        if (!byNameDate[key]) { byNameDate[key] = r; }
      }
    });
    var matches = [];
    var skipped = 0;
    (events || []).forEach(function (ev) {
      var parsed = parseGcalEvent(ev, settings, todayISO);
      if (!parsed) { skipped++; return; }
      var existing = null;
      if (ev.id && byEventId[ev.id]) { existing = byEventId[ev.id]; }
      if (!existing) {
        existing = byNameDate[normGuestName(parsed.reservation.guestName) + '|' + parsed.reservation.checkin] || null;
      }
      matches.push({
        eventId: ev.id || '',
        reservation: parsed.reservation,
        dp: parsed.dp,
        status: existing ? 'sudah-ada' : 'baru',
        existingId: existing ? existing.id : '',
        existingCheckout: existing ? existing.checkout : '',
        checkoutDiffers: !!(existing && existing.checkout !== parsed.reservation.checkout)
      });
    });
    matches.sort(function (a, b) {
      return a.reservation.checkin < b.reservation.checkin ? -1 :
        (a.reservation.checkin > b.reservation.checkin ? 1 : 0);
    });
    return { matches: matches, skipped: skipped };
  }

  /* ---------------- Dashboard ---------------- */

  function inMonth(iso, monthKey) {
    return typeof iso === 'string' && iso.slice(0, 7) === monthKey;
  }

  function computeDashboard(data, monthKey, today) {
    var y = +monthKey.slice(0, 4);
    var m = +monthKey.slice(5, 7) - 1;
    var dim = daysInMonth(y, m);
    var monthStart = monthKey + '-01';
    var nextMonthStart = toISODate(new Date(y, m + 1, 1));

    var reservations = data.reservations || [];
    var transactions = data.transactions || [];
    var leads = data.leads || [];
    var active = reservations.filter(function (r) { return r.status !== 'Dibatalkan'; });

    var bookingsCheckin = 0;
    var nightsOccupied = 0;
    var totalOutstanding = 0;
    active.forEach(function (r) {
      if (inMonth(r.checkin, monthKey)) { bookingsCheckin++; }
      if (isISODate(r.checkin) && isISODate(r.checkout)) {
        var s = r.checkin < monthStart ? monthStart : r.checkin;
        var e = r.checkout > nextMonthStart ? nextMonthStart : r.checkout;
        var n = diffDays(s, e);
        if (n > 0) { nightsOccupied += n; }
      }
      var c = reservationCalc(r, transactions, data.settings);
      /* 'Selesai' = menginap sudah lewat & dianggap beres, jadi sisanya
         bukan tagihan berjalan (booking lama hasil impor tidak membebani
         Sisa tagihan). Check-in, malam terisi & nilai booking tetap dihitung. */
      if (r.status !== 'Selesai') { totalOutstanding += c.remaining; }
    });

    var leadsThisMonth = leads.filter(function (l) { return inMonth(l.dateIn, monthKey); }).length;

    var moneyIn = 0;
    var moneyOut = 0;
    var unverified = [];
    transactions.forEach(function (tx) {
      if (tx.verifyStatus === 'Belum Dicek') { unverified.push(tx); }
      if (!inMonth(tx.date, monthKey) || tx.verifyStatus !== 'Terverifikasi') { return; }
      if (tx.type === 'Masuk') { moneyIn += +tx.amount || 0; }
      if (tx.type === 'Keluar') { moneyOut += +tx.amount || 0; }
    });

    /* Kinerja sumber lead (bulan yang dipilih). */
    var sourcePerf = LEAD_SOURCES.map(function (src) {
      var srcLeads = leads.filter(function (l) { return inMonth(l.dateIn, monthKey) && l.source === src; });
      var won = srcLeads.filter(function (l) { return l.status === 'Menang'; }).length;
      var bookingValue = 0;
      active.forEach(function (r) {
        /* Workbook memakai Tanggal Booking (bukan check-in) untuk nilai booking per sumber. */
        if (r.source === src && inMonth(r.bookingDate || r.checkin, monthKey)) {
          bookingValue += reservationCalc(r, transactions, data.settings).total;
        }
      });
      return {
        source: src,
        leads: srcLeads.length,
        won: won,
        conversion: srcLeads.length ? (won / srcLeads.length) * 100 : 0,
        bookingValue: bookingValue
      };
    });

    /* Perlu tindakan. */
    var upcomingCheckins = active
      .filter(function (r) {
        var d = diffDays(today, r.checkin);
        return isISODate(r.checkin) && d >= 0 && d <= 7;
      })
      .sort(function (a, b) { return a.checkin < b.checkin ? -1 : 1; });

    var overdueFollowups = leads.filter(function (l) {
      return l.nextFollowup && l.nextFollowup < today &&
        l.status !== 'Menang' && l.status !== 'Kalah';
    }).sort(function (a, b) { return a.nextFollowup < b.nextFollowup ? -1 : 1; });

    var dpOverdue = [];
    active.forEach(function (r) {
      if (r.status !== 'Menunggu DP' || !isISODate(r.checkin)) { return; }
      var c = reservationCalc(r, transactions, data.settings);
      if (c.remaining > 0 && diffDays(today, r.checkin) <= 3) {
        dpOverdue.push({ reservation: r, calc: c, daysToCheckin: diffDays(today, r.checkin) });
      }
    });
    dpOverdue.sort(function (a, b) { return a.reservation.checkin < b.reservation.checkin ? -1 : 1; });

    /* Hari di atas kapasitas ideal / maksimum di bulan ini. */
    var overIdealDays = [];
    var overMaxDays = [];
    for (var day = 1; day <= dim; day++) {
      var iso = monthKey + '-' + pad2(day);
      var pax = 0;
      active.forEach(function (r) {
        if (isISODate(r.checkin) && isISODate(r.checkout) && iso >= r.checkin && iso < r.checkout) {
          pax += +r.pax || 0;
        }
      });
      var lvl = capacityLevel(pax, data.settings);
      if (lvl === 'max') { overMaxDays.push({ date: iso, pax: pax }); }
      else if (lvl === 'ideal') { overIdealDays.push({ date: iso, pax: pax }); }
    }

    var nextCheckins = active
      .filter(function (r) { return isISODate(r.checkin) && r.checkin >= today; })
      .sort(function (a, b) { return a.checkin < b.checkin ? -1 : 1; })
      .slice(0, 5);

    var recentTx = transactions.slice().sort(function (a, b) {
      if (a.date !== b.date) { return a.date < b.date ? 1 : -1; }
      return (a.createdAt || '') < (b.createdAt || '') ? 1 : -1;
    }).slice(0, 5);

    var fixed = fixedMonthlyCost(data.operationalCosts);
    var be = breakevenNights(fixed.total, data.settings);

    /* Target bulanan vs realisasi (uang masuk terverifikasi bulan terpilih,
     * dan okupansi bulan terpilih vs settings.targetOccupancyPct). */
    var occupancyPct = dim ? (nightsOccupied / dim) * 100 : 0;
    var mt = monthlyTarget(data.settings, data.operationalCosts);
    var tp = targetProgress(moneyIn, mt.target);
    var occTargetPct = (data.settings && typeof data.settings.targetOccupancyPct === 'number' && data.settings.targetOccupancyPct > 0)
      ? +data.settings.targetOccupancyPct : null;
    var occProg = targetProgress(occupancyPct, occTargetPct || 0);
    var target = {
      target: mt.target,
      isDefault: mt.isDefault,
      actual: moneyIn,
      pct: tp.pct,
      diff: tp.diff,
      reached: tp.reached,
      hasTarget: tp.hasTarget,
      occ: {
        target: occTargetPct,
        actual: occupancyPct,
        pct: occProg.pct,
        diff: occProg.diff,
        reached: occProg.reached,
        hasTarget: occProg.hasTarget
      }
    };

    return {
      monthKey: monthKey,
      monthLabel: monthLabel(monthKey),
      daysInMonth: dim,
      bookingsCheckin: bookingsCheckin,
      nightsOccupied: nightsOccupied,
      occupancyPct: occupancyPct,
      leadsThisMonth: leadsThisMonth,
      moneyIn: moneyIn,
      moneyOut: moneyOut,
      netCash: moneyIn - moneyOut,
      totalOutstanding: totalOutstanding,
      accountBalances: accountBalances(transactions),
      target: target,
      sourcePerf: sourcePerf,
      actions: {
        unverified: unverified,
        upcomingCheckins: upcomingCheckins,
        overdueFollowups: overdueFollowups,
        dpOverdue: dpOverdue,
        overIdealDays: overIdealDays,
        overMaxDays: overMaxDays
      },
      nextCheckins: nextCheckins,
      recentTx: recentTx,
      fixedCost: fixed,
      breakeven: be
    };
  }

  /* ---------------- Agregasi chart ---------------- */

  /* Daftar kunci bulan kronologis: `count` bulan terakhir yang berakhir
   * di `endMonthKey` (inklusif). count dibatasi 1–24. */
  function monthKeysEndingAt(endMonthKey, count) {
    var n = Math.max(1, Math.min(24, count || 6));
    var y = +String(endMonthKey).slice(0, 4);
    var m = +String(endMonthKey).slice(5, 7) - 1;
    if (!y || m < 0 || m > 11) { return []; }
    var keys = [];
    for (var i = n - 1; i >= 0; i--) {
      var d = new Date(y, m - i, 1);
      keys.push(d.getFullYear() + '-' + pad2(d.getMonth() + 1));
    }
    return keys;
  }

  /* Label pendek bulan untuk chart: 'Jun 26'. */
  function monthShortLabel(monthKey) {
    var y = +String(monthKey).slice(0, 4);
    var m = +String(monthKey).slice(5, 7) - 1;
    if (!y || m < 0 || m > 11) { return monthKey; }
    return MONTHS_SHORT[m] + ' ' + String(y).slice(2);
  }

  /* Seri arus kas bulanan (hanya transaksi Terverifikasi).
   * Mengembalikan [{ monthKey, label, masuk, keluar, bersih }], kronologis. */
  function monthlyCashflow(transactions, endMonthKey, count) {
    var keys = monthKeysEndingAt(endMonthKey, count);
    var map = {};
    keys.forEach(function (k) {
      map[k] = { monthKey: k, label: monthShortLabel(k), masuk: 0, keluar: 0, bersih: 0 };
    });
    (transactions || []).forEach(function (tx) {
      if (!tx || tx.verifyStatus !== 'Terverifikasi') { return; }
      var k = monthKeyOf(tx.date);
      if (!map[k]) { return; }
      if (tx.type === 'Masuk') { map[k].masuk += +tx.amount || 0; }
      else if (tx.type === 'Keluar') { map[k].keluar += +tx.amount || 0; }
    });
    return keys.map(function (k) {
      var p = map[k];
      p.bersih = p.masuk - p.keluar;
      return p;
    });
  }

  /* Malam terisi dari reservasi aktif yang jatuh di bulan `monthKey`.
   * (Logika kliping yang sama dengan computeDashboard; sengaja tidak
   * memakai ulang computeDashboard agar fungsi ini tetap ringan.) */
  function nightsInMonth(reservations, monthKey) {
    var y = +String(monthKey).slice(0, 4);
    var m = +String(monthKey).slice(5, 7) - 1;
    if (!y || m < 0 || m > 11) { return 0; }
    var monthStart = monthKey + '-01';
    var nextStart = toISODate(new Date(y, m + 1, 1));
    var total = 0;
    (reservations || []).forEach(function (r) {
      if (!r || r.status === 'Dibatalkan') { return; }
      if (!isISODate(r.checkin) || !isISODate(r.checkout)) { return; }
      var s = r.checkin < monthStart ? monthStart : r.checkin;
      var e = r.checkout > nextStart ? nextStart : r.checkout;
      var n = diffDays(s, e);
      if (n > 0) { total += n; }
    });
    return total;
  }

  /* Seri okupansi bulanan: [{ monthKey, label, malam, hari, pct }]. */
  function monthlyOccupancy(reservations, endMonthKey, count) {
    return monthKeysEndingAt(endMonthKey, count).map(function (k) {
      var y = +k.slice(0, 4);
      var m = +k.slice(5, 7) - 1;
      var dim = daysInMonth(y, m);
      var nights = nightsInMonth(reservations, k);
      return { monthKey: k, label: monthShortLabel(k), malam: nights, hari: dim, pct: dim ? (nights / dim) * 100 : 0 };
    });
  }

  /* Tarif rata-rata satu malam dalam bulan `monthKey` (rata-rata nightRate
   * seluruh hari dalam bulan — sudah termasuk weekend & peak), dibulatkan
   * ke rupiah terdekat. Dipakai proyeksi forecast. */
  function blendedMonthlyRate(monthKey, settings) {
    var y = +String(monthKey).slice(0, 4);
    var m = +String(monthKey).slice(5, 7) - 1;
    if (!y || m < 0 || m > 11) { return 0; }
    var dim = daysInMonth(y, m);
    if (!dim) { return 0; }
    var sum = 0;
    for (var d = 1; d <= dim; d++) {
      sum += nightRate(monthKey + '-' + pad2(d), settings);
    }
    return Math.round(sum / dim);
  }

  /* Kunci bulan ke depan: [startMonthKey, +1, +2, ...] sebanyak `count`. */
  function monthKeysFrom(startMonthKey, count) {
    var y = +String(startMonthKey).slice(0, 4);
    var m = +String(startMonthKey).slice(5, 7) - 1;
    if (!y || m < 0 || m > 11) { return []; }
    var keys = [];
    for (var i = 0; i < count; i++) {
      var yy = y + Math.floor((m + i) / 12);
      var mm = (m + i) % 12;
      keys.push(yy + '-' + pad2(mm + 1));
    }
    return keys;
  }

  /* Forecast bulanan (v1.30.0): proyeksi pendapatan per bulan vs realisasi.
   *
   * MODEL (transparan, berbasis data yang ada):
   * - Terbooking (pasti): nilai reservasi AKTIF (bukan Dibatalkan),
   *   dialokasikan PER MALAM ke bulan tempat malam itu terjadi
   *   (menginap yang melintasi bulan dibagi); extra/diskon dialokasikan
   *   ke bulan check-in (satu kali, bukan per malam).
   * - Aktual: alokasi yang sama tapi HANYA reservasi 'Selesai' — basis
   *   yang sama dengan forecast agar apel-dengan-apel. BUKAN pembayaran
   *   terverifikasi (pelunasan lama tidak tercatat lengkap).
   * - Proyeksi tambahan: run-rate = rata-rata malam Selesai per bulan
   *   (total malam Selesai / jumlah bulan yang punya ≥1 malam Selesai);
   *   malam proyeksi = min(run-rate, sisa malam kosong bulan itu);
   *   nilainya = malam proyeksi × tarif rata-rata bulan itu
   *   (blendedMonthlyRate — sudah termasuk peak). Tanpa riwayat
   *   Selesai, proyeksi = 0 (forecast = terbooking saja).
   * - Forecast = Terbooking + Proyeksi.
   *
   * Mengembalikan { months: [{ monthKey, label, shortLabel, days,
   *   bookedNights, bookedRevenue, expectedNights, expectedRevenue,
   *   forecast, actual, actualNights }], runRate, runRateMonths,
   *   runRateNights, target }. */
  function monthlyForecast(data, startMonthKey, count) {
    var d = data || {};
    var settings = d.settings || {};
    var resList = d.reservations || [];
    var keys = monthKeysFrom(startMonthKey, count || 12);
    var map = {};
    keys.forEach(function (k) {
      var y = +k.slice(0, 4);
      var m = +k.slice(5, 7) - 1;
      map[k] = {
        monthKey: k, label: monthLabel(k), shortLabel: monthShortLabel(k),
        days: daysInMonth(y, m),
        bookedNights: 0, bookedRevenue: 0,
        expectedNights: 0, expectedRevenue: 0,
        forecast: 0, actual: 0, actualNights: 0
      };
    });
    /* Alokasi per malam (clipping seperti nightsInMonth). */
    function allocate(r, toActual) {
      if (!r || r.status === 'Dibatalkan') { return; }
      if (toActual && r.status !== 'Selesai') { return; }
      if (!isISODate(r.checkin) || !isISODate(r.checkout)) { return; }
      var rate = +r.ratePerNight || 0;
      keys.forEach(function (k) {
        var y = +k.slice(0, 4);
        var m = +k.slice(5, 7) - 1;
        var monthStart = k + '-01';
        var nextStart = toISODate(new Date(y, m + 1, 1));
        var s = r.checkin < monthStart ? monthStart : r.checkin;
        var e = r.checkout > nextStart ? nextStart : r.checkout;
        var n = diffDays(s, e);
        if (n <= 0) { return; }
        if (toActual) {
          map[k].actual += n * rate;
          map[k].actualNights += n;
        } else {
          map[k].bookedRevenue += n * rate;
          map[k].bookedNights += n;
        }
      });
      /* Extra/diskon: satu kali, ke bulan check-in. */
      var extra = (+r.extraCost || 0) - (+r.discount || 0);
      var ck = (r.checkin || '').slice(0, 7);
      if (extra !== 0 && map[ck]) {
        if (toActual) { map[ck].actual += extra; }
        else { map[ck].bookedRevenue += extra; }
      }
    }
    resList.forEach(function (r) { allocate(r, false); });
    resList.forEach(function (r) { allocate(r, true); });
    /* Run-rate dari riwayat Selesai (semua bulan, bukan hanya jendela). */
    var doneNights = 0;
    var doneMonths = {};
    resList.forEach(function (r) {
      if (!r || r.status !== 'Selesai') { return; }
      if (!isISODate(r.checkin) || !isISODate(r.checkout)) { return; }
      var n = nightsBetween(r.checkin, r.checkout);
      if (n <= 0) { return; }
      doneNights += n;
      for (var i = 0; i < n; i++) {
        doneMonths[addDaysISO(r.checkin, i).slice(0, 7)] = true;
      }
    });
    var doneMonthCount = Object.keys(doneMonths).length;
    var runRate = doneMonthCount ? doneNights / doneMonthCount : 0;
    /* Proyeksi + forecast per bulan. */
    var months = keys.map(function (k) {
      var p = map[k];
      var remaining = Math.max(0, p.days - p.bookedNights);
      var expN = Math.min(runRate, remaining);
      p.expectedNights = Math.round(expN * 10) / 10;
      p.expectedRevenue = Math.round(expN * blendedMonthlyRate(k, settings));
      p.forecast = p.bookedRevenue + p.expectedRevenue;
      return p;
    });
    return {
      months: months,
      runRate: Math.round(runRate * 10) / 10,
      runRateMonths: doneMonthCount,
      runRateNights: doneNights,
      target: +settings.monthlyTarget || 0
    };
  }

  /* Total per kategori untuk satu jenis transaksi ('Masuk'/'Keluar'),
   * bulan `monthKey` (null/'' = semua bulan), hanya Terverifikasi.
   * Mengembalikan [{ category, total }] urut terbesar dulu; kategori
   * dengan total 0 dibuang. */
  function categoryTotals(transactions, monthKey, type) {
    var sums = {};
    (transactions || []).forEach(function (tx) {
      if (!tx || tx.verifyStatus !== 'Terverifikasi') { return; }
      if (type && tx.type !== type) { return; }
      if (monthKey && monthKeyOf(tx.date) !== monthKey) { return; }
      var c = tx.category || 'Lainnya';
      sums[c] = (sums[c] || 0) + (+tx.amount || 0);
    });
    return Object.keys(sums).filter(function (c) { return sums[c] > 0; })
      .map(function (c) { return { category: c, total: sums[c] }; })
      .sort(function (a, b) { return b.total - a.total; });
  }

  /* Komposisi pemasukan satu bulan untuk donut dashboard:
   * { monthKey, items: [{ category, total }] (urut terbesar dulu), total }.
   * Hanya transaksi Masuk + Terverifikasi (memakai categoryTotals). */
  function incomeComposition(transactions, monthKey) {
    var items = categoryTotals(transactions, monthKey, 'Masuk');
    var total = items.reduce(function (s, it) { return s + (+it.total || 0); }, 0);
    return { monthKey: monthKey, items: items, total: total };
  }

  /* ---------------- Rekening (Fase 2) ---------------- */

  /* Label rekening dari settings, dengan default bila settings lama
   * belum punya accountLabels. */
  function accountLabels(settings) {
    var l = (settings && settings.accountLabels) || {};
    return {
      villa: (l.villa && String(l.villa).trim()) || DEFAULT_ACCOUNT_LABELS.villa,
      katering: (l.katering && String(l.katering).trim()) || DEFAULT_ACCOUNT_LABELS.katering
    };
  }

  function accountLabel(settings, key) {
    return accountLabels(settings)[key] || accountLabels(settings).villa;
  }

  /* Rekening sebuah transaksi; data lama tanpa field account = 'villa'. */
  function accountOf(tx) {
    return tx && tx.account === 'katering' ? 'katering' : 'villa';
  }

  /* Saran rekening dari kategori (pengguna bisa mengubah di form). */
  function suggestedAccount(category) {
    return CATERING_ACCOUNT_CATEGORIES.indexOf(category) !== -1 ? 'katering' : 'villa';
  }

  /* Saldo per rekening (semua waktu, hanya transaksi Terverifikasi):
   * { villa: { masuk, keluar, saldo }, katering: {...}, total: {...} }. */
  function accountBalances(transactions) {
    var out = {
      villa: { masuk: 0, keluar: 0, saldo: 0 },
      katering: { masuk: 0, keluar: 0, saldo: 0 },
      total: { masuk: 0, keluar: 0, saldo: 0 }
    };
    (transactions || []).forEach(function (tx) {
      if (!tx || tx.verifyStatus !== 'Terverifikasi') { return; }
      var a = accountOf(tx);
      var amt = +tx.amount || 0;
      if (tx.type === 'Masuk') { out[a].masuk += amt; out.total.masuk += amt; }
      else if (tx.type === 'Keluar') { out[a].keluar += amt; out.total.keluar += amt; }
    });
    ['villa', 'katering', 'total'].forEach(function (k) { out[k].saldo = out[k].masuk - out[k].keluar; });
    return out;
  }

  /* Ringkasan satu rekening dalam satu bulan (hanya transaksi Terverifikasi):
   * { masuk, keluar, bersih }. Dipakai tab Rekening untuk "bulan berjalan".
   * Transaksi tanpa field account = villa (accountOf); rekening tidak
   * dikenal diperlakukan sebagai villa. */
  function accountMonthSummary(transactions, account, monthKey) {
    var out = { masuk: 0, keluar: 0, bersih: 0 };
    var a = account === 'katering' ? 'katering' : 'villa';
    (transactions || []).forEach(function (tx) {
      if (!tx || tx.verifyStatus !== 'Terverifikasi') { return; }
      if (!inMonth(tx.date, monthKey)) { return; }
      if (accountOf(tx) !== a) { return; }
      var amt = +tx.amount || 0;
      if (tx.type === 'Masuk') { out.masuk += amt; }
      else if (tx.type === 'Keluar') { out.keluar += amt; }
    });
    out.bersih = out.masuk - out.keluar;
    return out;
  }

  /* ---------------- Target bulanan (Fase 2) ---------------- */

  /* Target bulanan efektif: settings.monthlyTarget bila > 0; bila tidak,
   * default = total biaya tetap bulanan (titik impas). */
  function monthlyTarget(settings, operationalCosts) {
    var t = settings ? +settings.monthlyTarget : NaN;
    if (t > 0) { return { target: t, isDefault: false }; }
    return { target: fixedMonthlyCost(operationalCosts).total, isDefault: true };
  }

  /* Progres realisasi vs target: { pct, diff (aktual − target), reached, hasTarget }. */
  function targetProgress(actual, target) {
    var a = +actual || 0;
    var t = +target || 0;
    if (t <= 0) { return { pct: 0, diff: a, reached: false, hasTarget: false }; }
    return { pct: (a / t) * 100, diff: a - t, reached: a >= t, hasTarget: true };
  }

  /* ---------------- Pandangan ke depan (Fase 2) ---------------- */

  /* Ringkasan `days` hari ke depan dari `today` (inklusif, malam [today, today+days)):
   * malam terisi vs kosong, malam weekend (Jumat/Sabtu per settings.weekendNights)
   * yang belum terisi, dan booking aktif yang masuk jendela itu.
   * Aturan malam sama dengan kalender: [check-in, check-out). */
  function forwardOutlook(reservations, today, days, settings) {
    var n = Math.max(1, Math.min(90, days || 30));
    var start = today;
    var end = addDaysISO(today, n);
    var weekend = (settings && settings.weekendNights) || [5, 6];
    var active = (reservations || []).filter(function (r) {
      return r && r.status !== 'Dibatalkan' && isISODate(r.checkin) && isISODate(r.checkout);
    });
    var occupied = {};
    active.forEach(function (r) {
      var d = r.checkin < start ? start : r.checkin;
      var e = r.checkout > end ? end : r.checkout;
      var nights = diffDays(d, e);
      for (var i = 0; i < nights; i++) { occupied[addDaysISO(d, i)] = r; }
    });
    var nightsOccupied = 0;
    var nightsBlocked = 0;
    var emptyWeekendNights = [];
    var blockedNights = [];
    var blockedWeekendNights = [];
    for (var j = 0; j < n; j++) {
      var iso = addDaysISO(today, j);
      if (occupied[iso]) { nightsOccupied++; continue; }
      var d = parseISO(iso);
      var isWk = d && weekend.indexOf(d.getDay()) !== -1;
      /* Malam terblokir (besok ada booking early check-in) bukan malam kosong. */
      var blk = blockedNightInfo(reservations, iso, settings);
      if (blk) {
        nightsBlocked++;
        var entry = {
          dateISO: iso,
          label: fmtDate(iso) + (d ? ' (' + DAYS_ID[d.getDay()] + ')' : ''),
          reason: blockedNightReason(blk),
          bookingId: blk.reservation.id,
          guestName: blk.reservation.guestName
        };
        blockedNights.push(entry);
        if (isWk) { blockedWeekendNights.push(entry); }
        continue;
      }
      if (isWk) {
        emptyWeekendNights.push({ dateISO: iso, label: fmtDate(iso) + ' (' + DAYS_ID[d.getDay()] + ')' });
      }
    }
    var bookings = active.filter(function (r) { return r.checkin < end && r.checkout > start; })
      .sort(function (a, b) { return a.checkin < b.checkin ? -1 : 1; })
      .map(function (r) {
        return { id: r.id, guestName: r.guestName, checkin: r.checkin, checkout: r.checkout,
          nights: nightsBetween(r.checkin, r.checkout), pax: +r.pax || 0, status: r.status };
      });
    return {
      start: start,
      end: end,
      days: n,
      nightsOccupied: nightsOccupied,
      nightsBlocked: nightsBlocked,
      nightsEmpty: n - nightsOccupied - nightsBlocked,
      occupancyPct: n ? (nightsOccupied / n) * 100 : 0,
      emptyWeekendNights: emptyWeekendNights,
      blockedNights: blockedNights,
      blockedWeekendNights: blockedWeekendNights,
      bookings: bookings
    };
  }

  /* ---------------- Pesanan katering (Fase 2) ---------------- */

  /* Harga per pax dari settings.catering untuk paket + jumlah makan.
   * '1x' = 40%, '2x' = 75%, 'Full' = 100% (harga parsial tersimpan di settings). */
  function cateringPricePerPax(settings, pkg, meals) {
    var list = (settings && settings.catering) || [];
    var found = null;
    for (var i = 0; i < list.length; i++) { if (list[i].package === pkg) { found = list[i]; break; } }
    if (!found) { return 0; }
    if (meals === '1x') { return +found.price1x || 0; }
    if (meals === '2x') { return +found.price2x || 0; }
    return +found.priceFull || 0;
  }

  /* Hitung pesanan: { pricePerPax, pax, total }. */
  function cateringOrderCalc(settings, pkg, meals, pax) {
    var price = cateringPricePerPax(settings, pkg, meals);
    var n = Math.max(0, parseInt(pax, 10) || 0);
    return { pricePerPax: price, pax: n, total: price * n };
  }

  /* Bundle villa + catering: tarif villa menurut tanggal/tier tamu ditambah
   * harga catering per pax x pax. Untuk contoh 1 malam + Full (3x makan),
   * hasil sama dengan tabel bundle 2027; meals lain mengikuti harga parsial. */
  function bundleCalc(settings, checkin, checkout, pax, cateringPackage, meals, cateringPax, checkinTime) {
    var nights = nightsBetween(checkin, checkout);
    var villaRate = nights > 0 ? suggestedRate(checkin, checkout, settings, pax, checkinTime) : null;
    var villaTotal = villaRate === null ? 0 : villaRate * nights;
    var katPax = cateringPax !== '' && cateringPax !== null && cateringPax !== undefined && +cateringPax > 0 ? +cateringPax : (+pax || 0);
    var catering = cateringPackage ? cateringOrderCalc(settings, cateringPackage, meals || 'Full', katPax) : { pricePerPax: 0, pax: 0, total: 0 };
    return {
      nights: nights,
      villaRatePerNight: villaRate,
      villaTotal: villaTotal,
      cateringPricePerPax: catering.pricePerPax,
      cateringPax: catering.pax,
      cateringTotal: catering.total,
      total: villaTotal + catering.total
    };
  }

  /* Perkiraan honor juru masak per event dari
   * operationalCosts.cateringLaborPerEvent: { items: [{ name, amount }], total }. */
  function cateringLaborEstimate(operationalCosts) {
    var items = ((operationalCosts || {}).cateringLaborPerEvent || []).map(function (it) {
      return { name: it.name, amount: +it.amount || 0 };
    });
    var total = items.reduce(function (s, it) { return s + it.amount; }, 0);
    return { items: items, total: total };
  }

  /* ---------------- Housekeeping turunan (Fase 2) ---------------- */

  /* Tugas turunan dari reservasi aktif: "Siapkan villa" H-1 sebelum check-in
   * dan "Bersihkan villa" pada hari check-out. Status selesai disimpan sebagai
   * daftar kunci di `doneKeys` ('prep:BK-…' / 'clean:BK-…').
   * Tugas yang sudah selesai dan tanggalnya lebih dari 7 hari lalu
   * disembunyikan; tugas yang belum selesai tetap tampil berapa pun usianya.
   * Urut: belum selesai dulu (tanggal terdekat dulu), selesai di belakang. */
  function derivedHousekeeping(reservations, doneKeys, today) {
    var done = {};
    (doneKeys || []).forEach(function (k) { done[k] = true; });
    var cutoff = addDaysISO(today, -7);
    var tasks = [];
    (reservations || []).forEach(function (r) {
      if (!r || r.status === 'Dibatalkan') { return; }
      if (!isISODate(r.checkin) || !isISODate(r.checkout)) { return; }
      var prepKey = 'prep:' + r.id;
      var cleanKey = 'clean:' + r.id;
      /* Jam check-in yang disepakati ditampilkan bila ada, agar jelas villa
       * harus sudah beres sebelum pagi (mis. early check-in 07.00). */
      var agreed = fmtTimeHM(r.agreedCheckinTime);
      tasks.push({
        key: prepKey, kind: 'prep', bookingId: r.id, guestName: r.guestName,
        date: addDaysISO(r.checkin, -1),
        title: 'Siapkan villa — ' + r.guestName,
        detail: 'Check-in ' + fmtDate(r.checkin) + (agreed ? ' ' + agreed : ''),
        done: !!done[prepKey]
      });
      tasks.push({
        key: cleanKey, kind: 'clean', bookingId: r.id, guestName: r.guestName,
        date: r.checkout,
        title: 'Bersihkan villa — ' + r.guestName,
        detail: 'Check-out ' + fmtDate(r.checkout),
        done: !!done[cleanKey]
      });
    });
    return tasks.filter(function (t) { return !t.done || t.date >= cutoff; })
      .sort(function (a, b) {
        if (a.done !== b.done) { return a.done ? 1 : -1; }
        if (a.date !== b.date) { return a.date < b.date ? -1 : 1; }
        return a.key < b.key ? -1 : 1;
      });
  }

  /* ---------------- Validasi bentuk data (untuk impor) ---------------- */

  var REQUIRED_ARRAYS = ['rooms', 'cateringMenus', 'waTemplates', 'leads', 'reservations', 'transactions', 'tasks', 'maintenance', 'inventory', 'marketing', 'guests', 'cateringOrders'];

  function validateData(d) {
    var errors = [];
    if (!d || typeof d !== 'object' || Array.isArray(d)) { return ['File bukan objek JSON yang valid.']; }
    if (typeof d.version !== 'number') { errors.push('Field "version" hilang.'); }
    if (!d.settings || typeof d.settings !== 'object') { errors.push('Field "settings" hilang.'); }
    if (!d.operationalCosts || typeof d.operationalCosts !== 'object') { errors.push('Field "operationalCosts" hilang.'); }
    REQUIRED_ARRAYS.forEach(function (k) {
      if (!Array.isArray(d[k])) { errors.push('Field "' + k + '" harus berupa daftar.'); }
    });
    return errors;
  }

  /* ---------------- Merge template WA default (V4) ---------------- */

  /* Selaraskan template WA dengan seed: hasil SELALU mengikuti struktur
   * seed (urutan, ID, judul, catatan); TEKS template dipertahankan dari
   * data live bila JUDULNYA cocok — teks live berbeda dari seed hanya di
   * nomor rekening template booking, dan itulah yang harus dipertahankan.
   * Template yang judulnya tidak ada di seed dibuang; template baru dari
   * seed ditambahkan dengan teks seed. Pencocokan memakai judul (bukan
   * ID) agar penomoran ulang ID tetap aman: data lama dengan nomor lama
   * otomatis mengikuti nomor baru tanpa duplikat. Tanpa defaults, daftar
   * dikembalikan apa adanya. Mengembalikan { list, added, changed } —
   * added = jumlah template baru dari seed; changed = daftar hasil
   * berbeda dari daftar saat ini. */
  function mergeWaTemplates(current, defaults) {
    var cur = Array.isArray(current) ? current : [];
    if (!defaults || !defaults.length) {
      return { list: cur.slice(), added: 0, changed: false };
    }
    var byTitle = {};
    cur.forEach(function (t) {
      if (t && t.title && !byTitle[t.title]) { byTitle[t.title] = t; }
    });
    var added = 0;
    var list = defaults.map(function (d) {
      if (!d || !d.id) { return d; }
      var c = d.title && byTitle[d.title];
      if (c && typeof c.text === 'string') {
        return { id: d.id, title: d.title, text: c.text, note: d.note };
      }
      added++;
      return d;
    });
    var changed = added > 0 || list.length !== cur.length;
    if (!changed) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].id !== cur[i].id || list[i].title !== cur[i].title ||
            list[i].text !== cur[i].text || list[i].note !== cur[i].note) {
          changed = true;
          break;
        }
      }
    }
    return { list: list, added: added, changed: changed };
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  /* ---------------- Kwitansi (v1.37.0) ---------------- */

  /* Terbilang: angka -> kata bahasa Indonesia. Port dari macro VBA di
   * Kwitansi.xlsm (Module1: Terbilang/Isi/Ratusan). Huruf kecil, tanpa
   * spasi di ujung ("enam juta", "seribu", "nol"). Desimal memakai
   * "koma", negatif diawali "minus". */
  var TERBILANG_SATUAN = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan'];
  var TERBILANG_IMBUHAN = ['', '', ' puluh', ' ratus'];
  var TERBILANG_AKHIRAN = ['', '', ' ribu', ' juta', ' milyar', ' triliun', ' biliun', ' ziliun'];

  function terbilangRatusan(cData) {
    var cHuruf = '';
    for (var nCount = cData.length; nCount >= 1; nCount--) {
      var dataDepan = parseInt(cData.charAt(0), 10) || 0;
      var sisaData = cData.slice(1);
      if (dataDepan !== 0) {
        if (nCount === 2 && parseInt(cData, 10) > 10 && parseInt(cData, 10) < 20) {
          var sisaVal = parseInt(sisaData, 10) || 0;
          cHuruf += (sisaVal === 1 ? ' se' : ' ' + TERBILANG_SATUAN[sisaVal]);
          cHuruf += (sisaVal === 1 ? '' : ' ') + 'belas';
          break; /* GoTo Keluar di VBA */
        } else {
          var se = (dataDepan === 1 && nCount !== 1);
          cHuruf += se ? ' se' : ' ' + TERBILANG_SATUAN[dataDepan];
          cHuruf += se ? TERBILANG_IMBUHAN[nCount].replace(/^\s+/, '') : TERBILANG_IMBUHAN[nCount];
        }
      }
      cData = sisaData;
    }
    return cHuruf;
  }

  function terbilangIsi(cAngka) {
    var cHuruf = '';
    var nLenData = Math.floor(cAngka.length / 3) + (cAngka.length % 3 === 0 ? 0 : 1);
    for (var nCount = nLenData; nCount >= 1; nCount--) {
      var take = cAngka.length - 3 * (nCount - 1);
      var cData = cAngka.slice(0, take > 0 ? take : 1);
      if (parseInt(cData, 10) !== 0) {
        var satuRibu = (nCount === 2 && parseInt(cData, 10) === 1);
        cHuruf += satuRibu ? ' se' : terbilangRatusan(cData);
        cHuruf += satuRibu ? TERBILANG_AKHIRAN[nCount].replace(/^\s+/, '') : TERBILANG_AKHIRAN[nCount];
        cHuruf = cHuruf.replace(/se ribu/g, 'seribu');
      }
      cAngka = nCount > 1 ? cAngka.slice(-3 * (nCount - 1)) : '';
    }
    return cHuruf;
  }

  function terbilang(n) {
    if (n === null || n === undefined || isNaN(+n)) { return ''; }
    var num = +n;
    if (Math.abs(num) >= 1e21) { return String(num); }
    var cHuruf = '';
    var cNumber = String(num < 0 ? num * -1 : num).trim();
    if (num < 0) { cHuruf = ' minus'; }
    var nPosDecs = cNumber.indexOf('.');
    var cFullNumber = nPosDecs === -1 ? cNumber : cNumber.slice(0, nPosDecs);
    var cDecsNumber = nPosDecs === -1 ? '' : cNumber.slice(nPosDecs + 1);
    if (parseInt(cFullNumber, 10) !== 0) {
      cHuruf += terbilangIsi(cFullNumber);
    } else {
      cHuruf = ' nol';
    }
    if (cDecsNumber !== '' && parseInt(cDecsNumber, 10) !== 0) {
      cHuruf += ' koma' + terbilangIsi(cDecsNumber);
    }
    return cHuruf.trim();
  }

  /* "Enam Juta Rupiah" — PROPER(terbilang) & " Rupiah" seperti sel G14
   * di sheet Kuitansi. */
  function terbilangRupiah(n) {
    var words = terbilang(n);
    if (!words) { return ''; }
    return words.split(' ').map(function (w) {
      return w ? w.charAt(0).toUpperCase() + w.slice(1) : w;
    }).join(' ') + ' Rupiah';
  }

  var ROMAN_MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

  /* Nomor kwitansi berikutnya: NNN/VTK/ROMAWI/TAHUN (format Excel
   * 001/VTK/XII/2025) — urutan per bulan+tahun. */
  /* Urai nomor kwitansi NNN/VTK/ROMAWI/TAHUN -> { seq, month, year }
   * atau null bila tidak cocok formatnya. Dipakai penomoran & counter. */
  function parseReceiptNumber(num) {
    if (typeof num !== 'string') { return null; }
    var mm = /^(\d+)\/VTK\/([IVX]+)\/(\d{4})$/.exec(num.trim());
    if (!mm) { return null; }
    var month = ROMAN_MONTHS.indexOf(mm[2]) + 1;
    if (month < 1) { return null; }
    return { seq: +mm[1], month: month, year: +mm[3] };
  }

  /* Nomor kwitansi berikutnya: format NNN/VTK/ROMAWI/TAHUN, urutan
   * dihitung ulang PER BULAN (v1.37.0; v1.39.0 sempat mengubahnya
   * jadi per tahun + counter persisten, DIBATALKAN di v1.40.0 karena
   * pemilik bilang hitung ulang per bulan tidak apa-apa — yang dia
   * maksud "urutan" adalah susunan field format kwitansi). */
  function nextReceiptNumber(receipts, dateISO) {
    var now = new Date();
    var y = +(String(dateISO || '').slice(0, 4)) || now.getFullYear();
    var m = +(String(dateISO || '').slice(5, 7)) || (now.getMonth() + 1);
    if (m < 1 || m > 12) { m = 1; }
    var roman = ROMAN_MONTHS[m - 1];
    var max = 0;
    (receipts || []).forEach(function (rc) {
      if (!rc) { return; }
      var p = parseReceiptNumber(rc.number);
      if (p && p.month === m && p.year === y) { max = Math.max(max, p.seq); }
    });
    return pad3(max + 1) + '/VTK/' + roman + '/' + y;
  }

  /* Total rincian item kwitansi (qty x harga per baris). */
  function receiptItemsTotal(items) {
    var total = 0;
    (items || []).forEach(function (it) {
      total += (+it.qty || 0) * (+it.price || 0);
    });
    return total;
  }

  /* Terbayar terverifikasi per jenis kwitansi (v1.38.0): villa =
   * Pembayaran Tamu (dikurangi Refund Tamu, seperti paidForBooking);
   * extra = Pembayaran Extra Bed + Pendapatan Katering yang merujuk
   * booking ini. Dipakai draf kwitansi per jenis. */
  function paidForBookingSplit(bookingId, transactions) {
    var villa = 0;
    var extra = 0;
    if (!bookingId) { return { villa: 0, extra: 0 }; }
    (transactions || []).forEach(function (tx) {
      if (tx.bookingId !== bookingId || tx.verifyStatus !== 'Terverifikasi') { return; }
      if (tx.type === 'Masuk' && tx.category === 'Pembayaran Tamu') { villa += +tx.amount || 0; }
      if (tx.type === 'Masuk' && (tx.category === 'Pembayaran Extra Bed' || tx.category === 'Pendapatan Katering')) { extra += +tx.amount || 0; }
      if (tx.type === 'Keluar' && tx.category === 'Refund Tamu') { villa -= +tx.amount || 0; }
    });
    return { villa: villa, extra: extra };
  }

  /* Pilihan "Untuk Pembayaran" kwitansi (v1.41.0, urutan sesuai
   * permintaan pemilik; v1.42.0: bisa beberapa pilihan sekaligus):
   * checkbox di form; prefill memilih yang sesuai (DP sebagian ->
   * DP Villa; lunas/penuh -> Pelunasan Villa; katering -> semua
   * bagian yang ada). */
  var RECEIPT_PAYMENTS = ['Pembayaran DP Villa', 'Pembayaran Catering', 'Pembayaran Kamar VIP', 'Pembayaran Extra Bed', 'Pembayaran Pelunasan Villa'];

  /* Urutan kanonis "Untuk Pembayaran" untuk tampilan (v1.43.0):
   * villa dulu (DP, Pelunasan), lalu extra sesuai urutan dropdown.
   * Urutan checkbox di form mengikuti RECEIPT_PAYMENTS, jadi tanpa
   * ini urutan tampil bisa terbalik setelah simpan. */
  var RECEIPT_PAYMENT_ORDER = ['Pembayaran DP Villa', 'Pembayaran Pelunasan Villa', 'Pembayaran Catering', 'Pembayaran Kamar VIP', 'Pembayaran Extra Bed'];

  /* Normalisasi "Untuk Pembayaran" (v1.42.0: disimpan sebagai array
   * karena bisa beberapa pilihan). Menerima array (v1.42.0+), string
   * lama (v1.37.0–v1.41.0), atau kosong -> []. Hasil selalu dalam
   * urutan kanonis; nilai tak dikenal (lama) tetap di akhir. */
  function receiptPayments(forPayment) {
    var list;
    if (Array.isArray(forPayment)) {
      list = forPayment.filter(function (p) { return typeof p === 'string' && p; });
    } else if (typeof forPayment === 'string' && forPayment) {
      list = [forPayment];
    } else {
      return [];
    }
    return list.slice().sort(function (a, b) {
      var ia = RECEIPT_PAYMENT_ORDER.indexOf(a);
      var ib = RECEIPT_PAYMENT_ORDER.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }

  /* Teks tampil "Untuk Pembayaran" (v1.42.0): satu pilihan tampil
   * apa adanya; beberapa pilihan digabung dengan awalan "Pembayaran "
   * bersama — "Pembayaran Catering, Kamar VIP & Extra Bed". Nilai
   * lama tanpa awalan itu digabung apa adanya dengan koma. */
  function receiptPaymentsText(forPayment) {
    var list = receiptPayments(forPayment);
    if (!list.length) { return ''; }
    if (list.length === 1) { return list[0]; }
    var allPrefixed = list.every(function (p) { return p.indexOf('Pembayaran ') === 0; });
    if (!allPrefixed) { return list.join(', '); }
    var parts = list.map(function (p) { return p.slice('Pembayaran '.length); });
    return 'Pembayaran ' + parts.slice(0, -1).join(', ') + ' & ' + parts[parts.length - 1];
  }

  /* Sisa pelunasan villa: total sewa villa (malam x tarif - diskon)
   * dikurangi pembayaran villa terverifikasi (v1.45.0, untuk preset
   * rincian "Pelunasan Villa"). */
  function villaBalance(res, transactions, settings) {
    if (!res) { return 0; }
    var calc = reservationCalc(res, transactions || [], settings || {});
    var villaTotal = Math.max(0, calc.nights * (+res.ratePerNight || 0) - (+res.discount || 0));
    return Math.max(0, villaTotal - paidForBookingSplit(res.id, transactions || []).villa);
  }

  /* Draf kwitansi dari reservasi (v1.43.0: SATU jenis kwitansi —
   * pembedaan villa/katering dihapus atas permintaan pemilik; yang
   * berubah hanya isinya). Jumlah = seluruh pembayaran terverifikasi
   * booking itu (villa + extra); bila belum ada, total booking.
   * Keterangan = semua yang dibayar: villa sebagian -> DP Villa,
   * villa lunas -> Pelunasan Villa, plus bagian extra yang ada bila
   * extra ikut dibayar (atau belum ada pembayaran sama sekali).
   * Rincian: pembayaran sebagian -> satu baris gabungan; lunas/belum
   * bayar -> rincian lengkap (sewa villa + diskon + extra bed + VIP
   * + katering). */
  function receiptFromReservation(data, reservationId) {
    var d = data || {};
    var r = null;
    (d.reservations || []).forEach(function (x) { if (x && x.id === reservationId) { r = x; } });
    if (!r) { return null; }
    var settings = d.settings || {};
    var calc = reservationCalc(r, d.transactions || [], settings);
    var split = paidForBookingSplit(r.id, d.transactions || []);
    var bd = extraCostBreakdown(r, settings);
    var katPax = (r.cateringPax !== '' && r.cateringPax > 0) ? r.cateringPax : (r.pax || 0);
    var katCalc = r.cateringPackage
      ? cateringOrderCalc(settings, r.cateringPackage, r.cateringMeals || 'Full', katPax)
      : { pricePerPax: 0, pax: 0, total: 0 };
    /* Jaga-jaga: extraCost tersimpan bisa melebihi rincian (data lama). */
    var extraStored = +r.extraCost || 0;
    var extraDiff = Math.max(0, extraStored - bd.total);
    var villaTotal = Math.max(0, calc.nights * (+r.ratePerNight || 0) - (+r.discount || 0));
    var extraTotal = bd.total + extraDiff + katCalc.total;
    var total = villaTotal + extraTotal;
    var paid = split.villa + split.extra;
    var draft = {
      reservationId: r.id,
      guestName: r.guestName || '',
      city: 'Bogor',
      date: todayISO(),
      receiver: 'Manajemen Villa Taman Kelinci',
      checkin: r.checkin || '',
      checkout: r.checkout || '',
      number: nextReceiptNumber(d.receipts || [], todayISO())
    };
    draft.amount = paid > 0 ? paid : total;
    var fp = [];
    if (split.villa > 0) {
      fp.push(split.villa < villaTotal ? 'Pembayaran DP Villa' : 'Pembayaran Pelunasan Villa');
    } else if (paid === 0) {
      fp.push('Pembayaran Pelunasan Villa');
    }
    var extraParts = [];
    if (katCalc.total > 0) { extraParts.push('Pembayaran Catering'); }
    if (bd.vipCost > 0) { extraParts.push('Pembayaran Kamar VIP'); }
    if (bd.extraBedCost > 0) { extraParts.push('Pembayaran Extra Bed'); }
    if (split.extra > 0 || paid === 0) { fp = fp.concat(extraParts); }
    draft.forPayment = fp;
    if (paid > 0 && paid < total) {
      draft.items = [{ desc: receiptPaymentsText(fp), qty: 1, price: draft.amount }];
    } else {
      draft.items = [{ desc: 'Sewa Villa (' + calc.nights + ' malam)', qty: 1, price: calc.nights * (+r.ratePerNight || 0) }]
        .concat(+r.discount ? [{ desc: 'Diskon', qty: 1, price: -(+r.discount) }] : []);
      if (bd.extraBedCost > 0) {
        draft.items.push({ desc: 'Extra bed (' + fmtNum(r.extraBeds) + ' bed)', qty: 1, price: bd.extraBedCost });
      }
      if (bd.vipCost > 0) {
        draft.items.push({ desc: 'Kamar VIP (' + fmtNum(r.vipRooms) + ' kamar x ' + calc.nights + ' malam)', qty: 1, price: bd.vipCost });
      }
      if (extraDiff > 0) {
        draft.items.push({ desc: 'Biaya tambahan', qty: 1, price: extraDiff });
      }
      if (katCalc.total > 0) {
        draft.items.push({ desc: 'Katering ' + r.cateringPackage + ' (' + (r.cateringMeals || 'Full') + ', ' + fmtNum(katCalc.pax) + ' pax)', qty: katCalc.pax, price: katCalc.pricePerPax });
      }
    }
    return draft;
  }

  return {
    MONTHS_SHORT: MONTHS_SHORT,
    MONTHS_FULL: MONTHS_FULL,
    DAYS_ID: DAYS_ID,
    LEAD_SOURCES: LEAD_SOURCES,
    LEAD_STATUSES: LEAD_STATUSES,
    LOST_REASONS: LOST_REASONS,
    RES_STATUSES: RES_STATUSES,
    TX_TYPES: TX_TYPES,
    TX_CATEGORIES: TX_CATEGORIES,
    TX_METHODS: TX_METHODS,
    TX_VERIFY: TX_VERIFY,
    ACCOUNT_KEYS: ACCOUNT_KEYS,
    HOLIDAYS: HOLIDAYS,
    holidayFor: holidayFor,
    DEFAULT_ACCOUNT_LABELS: DEFAULT_ACCOUNT_LABELS,
    CATERING_MEALS: CATERING_MEALS,
    MNT_STATUSES: MNT_STATUSES,
    INV_CONDITIONS: INV_CONDITIONS,
    CK_STATUSES: CK_STATUSES,
    pad2: pad2,
    pad3: pad3,
    isISODate: isISODate,
    parseISO: parseISO,
    toISODate: toISODate,
    todayISO: todayISO,
    addDaysISO: addDaysISO,
    diffDays: diffDays,
    monthKeyOf: monthKeyOf,
    currentMonthKey: currentMonthKey,
    daysInMonth: daysInMonth,
    monthLabel: monthLabel,
    fmtDate: fmtDate,
    fmtDateFull: fmtDateFull,
    fmtDateTime: fmtDateTime,
    fmtSyncTime: fmtSyncTime,
    fmtTimeHM: fmtTimeHM,
    fmtRp: fmtRp,
    fmtRpShort: fmtRpShort,
    fmtNum: fmtNum,
    fmtPct: fmtPct,
    monthKeysEndingAt: monthKeysEndingAt,
    monthShortLabel: monthShortLabel,
    monthlyCashflow: monthlyCashflow,
    blendedMonthlyRate: blendedMonthlyRate,
    monthlyForecast: monthlyForecast,
    monthlyOccupancy: monthlyOccupancy,
    nightsInMonth: nightsInMonth,
    categoryTotals: categoryTotals,
    incomeComposition: incomeComposition,
    accountLabels: accountLabels,
    accountLabel: accountLabel,
    accountOf: accountOf,
    suggestedAccount: suggestedAccount,
    accountBalances: accountBalances,
    accountMonthSummary: accountMonthSummary,
    monthlyTarget: monthlyTarget,
    targetProgress: targetProgress,
    forwardOutlook: forwardOutlook,
    cateringPricePerPax: cateringPricePerPax,
    cateringOrderCalc: cateringOrderCalc,
    bundleCalc: bundleCalc,
    tariffs2027: tariffs2027,
    tariffTier2027: tariffTier2027,
    cateringLaborEstimate: cateringLaborEstimate,
    derivedHousekeeping: derivedHousekeeping,
    peakForNight: peakForNight,
    peakMinNightsWarning: peakMinNightsWarning,
    nightRate: nightRate,
    suggestedRate: suggestedRate,
    nightsBetween: nightsBetween,
    deadlineDays: deadlineDays,
    paidForBooking: paidForBooking,
    reservationCalc: reservationCalc,
    extraCostBreakdown: extraCostBreakdown,
    findOverlap: findOverlap,
    wantsEarlyCheckin: wantsEarlyCheckin,
    turnoverConflict: turnoverConflict,
    blockedNightInfo: blockedNightInfo,
    blockedNightReason: blockedNightReason,
    mergeWaTemplates: mergeWaTemplates,
    capacityLevel: capacityLevel,
    guestStats: guestStats,
    guestDonutItems: guestDonutItems,
    nextId: nextId,
    fixedMonthlyCost: fixedMonthlyCost,
    breakevenNights: breakevenNights,
    calendarCells: calendarCells,
    reservationsOnDate: reservationsOnDate,
    parseGcalEvent: parseGcalEvent,
    matchGcalEvents: matchGcalEvents,
    GCAL_CALENDAR_NAME: GCAL_CALENDAR_NAME,
    computeDashboard: computeDashboard,
    validateData: validateData,
    deepClone: deepClone,
    terbilang: terbilang,
    terbilangRupiah: terbilangRupiah,
    nextReceiptNumber: nextReceiptNumber,
    parseReceiptNumber: parseReceiptNumber,
    receiptItemsTotal: receiptItemsTotal,
    RECEIPT_PAYMENTS: RECEIPT_PAYMENTS,
    receiptPayments: receiptPayments,
    receiptPaymentsText: receiptPaymentsText,
    paidForBookingSplit: paidForBookingSplit,
    receiptFromReservation: receiptFromReservation,
    villaBalance: villaBalance,
  };
});
