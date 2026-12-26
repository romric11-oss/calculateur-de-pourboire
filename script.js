(function () {
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var CUR = {
    XOF: { sym: 'FCFA', dec: 0, sample: 18500, note: 'Arrondi au franc CFA le plus proche.' },
    EUR: { sym: '€', dec: 2, sample: 42, note: 'Arrondi au centime.' },
    USD: { sym: '$', dec: 2, sample: 48, note: 'Arrondi au cent.' }
  };
  var PRESETS = [0, 5, 10, 15, 20];
  var CIRC = 2 * Math.PI * 96;

  var state = { bill: 18500, pct: 10, ppl: 2, cur: 'XOF' };
  var touched = false;
  var shown = {};

  var arc = $('arc');
  arc.style.strokeDasharray = CIRC;  
  arc.style.strokeDashoffset = CIRC;

  function fmt(n) {
    var d = CUR[state.cur].dec;
    return new Intl.NumberFormat('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
  }
  function round(v) {
    var k = Math.pow(10, CUR[state.cur].dec);
    return Math.round(v * k) / k;
  }
  function parseBill(v) {
    var n = parseFloat(String(v).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'));
    return isFinite(n) && n > 0 ? n : 0;
  }

  function setNum(id, to) {
    var el = $(id);
    var from = shown[id] === undefined ? to : shown[id];
    shown[id] = to;
    if (el._raf) cancelAnimationFrame(el._raf);
    if (reduce || from === to) { el.textContent = fmt(to); return; }
    var t0 = performance.now(), dur = 260;
    (function step(t) {
      var k = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (k < 1) el._raf = requestAnimationFrame(step);
      else el.textContent = fmt(to);
    })(t0);
  }

  // Chips
  var chipBox = $('chips');
  PRESETS.forEach(function (p) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.dataset.pct = p;
    b.textContent = p + ' %';
    b.addEventListener('click', function () { setPct(p); });
    chipBox.appendChild(b);
  });

  function setPct(p) {
    state.pct = p;
    $('tipRange').value = p;
    update();
  }

  function update() {
    var bill = state.bill;
    var tip = round(bill * state.pct / 100);
    var total = round(bill + tip);
    var each = round(total / state.ppl);
    var tipEach = round(tip / state.ppl);

    setNum('tipAmt', tip);
    setNum('total', total);
    setNum('perPerson', each);
    setNum('tipEach', tipEach);

    var frac = total > 0 ? tip / total : 0;
    arc.style.strokeDashoffset = CIRC * (1 - Math.min(1, frac));

    $('tipVal').textContent = state.pct + ' %';
    $('ppl').textContent = state.ppl;
    $('minus').disabled = state.ppl <= 1;
    $('plus').disabled = state.ppl >= 50;
    $('note').textContent = CUR[state.cur].note;
    Array.prototype.forEach.call(chipBox.children, function (c) {
      c.setAttribute('aria-pressed', String(Number(c.dataset.pct) === state.pct));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-cur], .u'), function (e) {
      e.textContent = CUR[state.cur].sym;
    });
  }

  // Events
  $('bill').addEventListener('input', function (e) {
    touched = true;
    $('hint').hidden = true;
    state.bill = parseBill(e.target.value);
    update();
  });
  $('bill').addEventListener('blur', function (e) {
    e.target.value = state.bill ? fmt(state.bill) : '';
  });
  $('tipRange').addEventListener('input', function (e) { setPct(Number(e.target.value)); });
  $('minus').addEventListener('click', function () { state.ppl = Math.max(1, state.ppl - 1); update(); });
  $('plus').addEventListener('click', function () { state.ppl = Math.min(50, state.ppl + 1); update(); });
  $('cur').addEventListener('change', function (e) {
    state.cur = e.target.value;
    shown = {};
    if (!touched) {
      state.bill = CUR[state.cur].sample;
      $('bill').value = fmt(state.bill);
    }
    update();
  });

  $('bill').value = fmt(state.bill);
  update();
})();
