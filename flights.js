// ============================================================
// M&M AIR FLIGHTS — used by the booking pages, the boarding pass
// and the QR scan page (verify.html).
// Flights are edited in Mamin Admin (mamin.is-cool.dev/admin). The list below is
// only used until Admin has saved flights, or if the Worker can't be reached.
// ============================================================
var AIRLINES = {
  HM: { name: 'Hawaimin', color1: '#2E9CD6', color2: '#2FBF71', color3: '#FF6FA5' },
  TX: { name: 'Teximac',  color1: '#005C5C', color2: '#003c3c', color3: '#3E8E8E' },
  AW: { name: 'Anywair',  color1: '#6C4BD8', color2: '#FF9F43', color3: '#FFD93D' }
};
// Hawaimin and Teximac fly to real places (Hawaii and Texas). Anywair flies to made-up places.

var FLIGHTS = [
  { no: 'HM 12', airline: 'HM', to: 'Palm Bay',    code: 'PLB', gate: 'A1', depart: '09:15', minutes: 95,  fare: 120 },
  { no: 'HM 7',  airline: 'HM', to: 'Coral Cove',  code: 'CRC', gate: 'A2', depart: '11:40', minutes: 70,  fare: 95  },
  { no: 'HM 21', airline: 'HM', to: 'Shell Shore', code: 'SHS', gate: 'A1', depart: '14:30', minutes: 120, fare: 140 },
  { no: 'TX 45', airline: 'TX', to: 'Canyon City', code: 'CYC', gate: 'B2', depart: '10:05', minutes: 150, fare: 150 },
  { no: 'TX 19', airline: 'TX', to: 'Pine Ridge',  code: 'PNR', gate: 'B1', depart: '13:20', minutes: 85,  fare: 110 },
  { no: 'TX 33', airline: 'TX', to: 'Rustwood',    code: 'RWD', gate: 'B2', depart: '16:45', minutes: 110, fare: 135 },
  { no: 'AW 1',  airline: 'AW', to: 'Cloudtopia',  code: 'CLT', gate: 'C1', depart: '08:30', minutes: 120, fare: 99  },
  { no: 'AW 9',  airline: 'AW', to: 'Marshmallow Mountain', code: 'MSM', gate: 'C2', depart: '12:15', minutes: 90, fare: 89 },
  { no: 'AW 42', airline: 'AW', to: 'Nowhere',     code: 'NWH', gate: 'C1', depart: '17:30', minutes: 150, fare: 142 }
];

var CABINS = {
  E: { name: 'Economy', rows: [10, 30], group: [3, 4], extra: 0  },
  P: { name: 'Premium', rows: [5, 9],   group: [2, 2], extra: 60 },
  F: { name: 'First',   rows: [1, 4],   group: [1, 1], extra: 150 }
};

var MMAir = {
  findFlight: function (no) { return FLIGHTS.find(function (f) { return f.no === no; }) || null; },

  // "09:15" -> "9:15 AM"
  time12: function (t) {
    var p = t.split(':'), h = +p[0], m = p[1];
    return ((h + 11) % 12 + 1) + ':' + m + ' ' + (h < 12 ? 'AM' : 'PM');
  },
  addMinutes: function (t, mins) {
    var p = t.split(':'), total = (+p[0]) * 60 + (+p[1]) + mins;
    total = ((total % 1440) + 1440) % 1440;
    return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
  },
  // "2026-12-16" -> "WED 16 DEC"
  prettyDate: function (iso) {
    var d = new Date(iso + 'T12:00:00');
    if (isNaN(d)) return iso;
    return d.toLocaleDateString('en-US', { weekday: 'short', day: '2-digit', month: 'short' }).toUpperCase().replace(',', '');
  },
  todayISO: function () {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  },

  rand: function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); },
  seat: function (cabin, pref) {
    var c = CABINS[cabin] || CABINS.E;
    var letters = cabin === 'F' ? { window: 'AF', aisle: 'CD', middle: 'CD' }
                                : { window: 'AF', aisle: 'CD', middle: 'BE' };
    var pool = letters[pref] || 'ABCDEF';
    return MMAir.rand(c.rows[0], c.rows[1]) + pool[MMAir.rand(0, pool.length - 1)];
  },
  confCode: function () {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < 6; i++) s += chars[MMAir.rand(0, chars.length - 1)];
    return s;
  },

  // Boarding pass data <-> short text for the QR code link
  encode: function (p) {
    // name|flight|yyyymmdd|cabin|seat|group|conf  (short, so the QR code stays easy to scan)
    var txt = [p.name, p.flight.replace(' ', ''), p.date.replace(/-/g, ''), p.cabin, p.seat, p.group, p.conf].join('|');
    return btoa(unescape(encodeURIComponent(txt))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  decode: function (str) {
    try {
      str = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
      while (str.length % 4) str += '=';
      var a = decodeURIComponent(escape(atob(str))).split('|');
      if (a.length !== 7) return null;
      var d = a[2];
      return { name: a[0], flight: a[1].replace(/^([A-Z]+)(\d+)$/, '$1 $2'), date: d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6, 8),
               cabin: a[3], seat: a[4], group: a[5], conf: a[6] };
    } catch (e) { return null; }
  },
  verifyUrl: function (p) {
    return 'https://mamin.is-cool.dev/air/verify.html?p=' + MMAir.encode(p);
  },

  // Draws a QR code into an element
  drawQR: function (el, text, cell) {
    var qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    el.innerHTML = qr.createSvgTag({ cellSize: cell || 4, margin: 2, scalable: true });
  },

  esc: function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
};

// ---------- departure times and statuses ----------
// The departure time after any delay
MMAir.dep = function (f) { return f.status === 'delayed' && f.delayedTo ? f.delayedTo : f.depart; };
MMAir.mins = function (t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1]); };
// Status of one flight right now: { text, cls } where cls is on | board | final | delay | gone | cancel
MMAir.status = function (f, nowMins) {
  var st = (window.MaminSettings && MaminSettings.get()) || {};
  if (nowMins == null) { var n = new Date(); nowMins = n.getHours() * 60 + n.getMinutes(); }
  if (st.airClosed || f.status === 'cancelled') return { text: 'Cancelled', cls: 'cancel' };
  var dep = MMAir.mins(MMAir.dep(f));
  if (nowMins >= dep) return { text: 'Departed', cls: 'gone' };
  if (nowMins >= dep - 10) return { text: 'Final call', cls: 'final' };
  if (nowMins >= dep - 30) return { text: 'Boarding', cls: 'board' };
  if (f.status === 'delayed') return { text: 'Delayed', cls: 'delay' };
  return { text: 'On time', cls: 'on' };
};
// Booking closes 30 minutes before departure (or before the delayed departure)
MMAir.BOOK_CUTOFF = 30;
MMAir.bookingClosed = function (f, dateISO) {
  var today = MMAir.todayISO();
  if (!dateISO || dateISO > today) return false;
  if (dateISO < today) return true;
  var n = new Date();
  return n.getHours() * 60 + n.getMinutes() >= MMAir.mins(MMAir.dep(f)) - MMAir.BOOK_CUTOFF;
};
// Everything a departure board needs, sorted by departure time.
// After the last flight of the day has gone, it shows tomorrow's schedule.
MMAir.board = function () {
  var st0 = (window.MaminSettings && MaminSettings.get()) || {};
  var n = new Date(), now = n.getHours() * 60 + n.getMinutes();
  var live = FLIGHTS.filter(function (f) { return f.status !== 'cancelled'; });
  var last = Math.max.apply(null, live.map(function (f) { return MMAir.mins(MMAir.dep(f)); }).concat([-1]));
  var tomorrow = live.length && now >= last;
  return FLIGHTS.slice().sort(function (a, b) { return MMAir.mins(MMAir.dep(a)) - MMAir.mins(MMAir.dep(b)); }).map(function (f) {
    var s = MMAir.status(f, tomorrow ? -1 : now);
    if (tomorrow && s.cls !== 'cancel') s = { text: 'Tomorrow', cls: 'on' };
    var why = f.reason && (s.cls === 'cancel' || s.cls === 'delay') && !(st0.airClosed && f.status !== 'cancelled') ? f.reason : '';
    return { f: f, time: MMAir.time12(MMAir.dep(f)), was: f.status === 'delayed' && f.delayedTo ? MMAir.time12(f.depart) : '', text: s.text, cls: s.cls, why: why };
  });
};

// Flights edited in Mamin Admin replace the built-in list
(function () {
  try {
    var fl = window.MaminSettings && MaminSettings.get().flights;
    if (Array.isArray(fl) && fl.length) { FLIGHTS.length = 0; fl.forEach(function (f) { FLIGHTS.push(f); }); }
  } catch (e) {}
})();
