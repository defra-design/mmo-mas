// DESIGN EXPLORATION — the Review consultation responses task for
// MLA/2026/10016 (Bude outfall pipe repair), on fixed dates. The live cases
// show it mid-consultation (MLA/2026/10006) and closed with every consultee
// responded (MLA/2026/10016); this shows the states they can't, as one story:
//
// - Just started: nothing in yet
// - Responses coming in: before the closing date, some positions recorded
// - Closing date passed: Cornwall IFCA did not respond
// - Closing date extended (after it passed): Cornwall IFCA is awaiting response again
// - Done: Cornwall IFCA responded in the extra time, every position recorded,
//   and the task locked, as every task will be once Done (not built on the live
//   cases yet)
//
// Consultation started 10/11/2026 with the 14-day consultee period, so the
// closing date is 24/11/2026, and public comments close 21 days after the start,
// on 01/12/2026. The extension is 7 days, to 01/12/2026.
//
// Only Cornwall IFCA's record opens, as it's the one whose state changes. The
// other links go nowhere. Nothing is kept: switching the bar or reloading
// starts again.
(function () {
  var STARTED = '2026-11-10';
  var CLOSING = '2026-11-24';
  var EXTENDED_TO = '2026-12-01';
  var COMMENTS_CLOSE = '2026-12-01';

  var IFCA = {
    id: 'bude-ifca', name: 'Cornwall Inshore Fisheries and Conservation Authority', type: 'Request for advice', on: '2026-11-28',
    asked: 'We would like your advice on any effect on fishing, potting boats launching from Bude, or bait digging near the outfall.',
    by: 'Robert Penhale',
    response: [
      'Thank you for consulting Cornwall IFCA. We have no objection to the works.',
      'Two crab and lobster boats launch from the Summerleaze slipway between April and October. Working in March and April, at low tide, should not stop them launching, but the contractor should keep the slipway clear when the boats are going out or coming back in.',
      'There is some bait digging for lugworm on the lower beach near the outfall. We recommend that the applicant puts up a notice at the top of the slipway explaining where the works are and how long they will last.'
    ],
    action: 'Advisory',
    position: 'No objection. We will add an advisory to keep the slipway clear when the crab and lobster boats are launching or landing, and to put up a notice for bait diggers.'
  };
  var CONSULTEES = [
    { id: 'bude-cornwall', name: 'Cornwall Council', type: 'Application notification', notified: true },
    IFCA,
    { id: 'bude-ea', name: 'Environment Agency', type: 'Request for advice', on: '2026-11-21', action: 'Condition' },
    { id: 'bude-mmo', name: 'Hayle Marine Management Organisation Coastal Office', type: 'Request for advice', on: '2026-11-16', action: 'Condition' },
    { id: 'bude-mca', name: 'Maritime and Coastguard Agency', type: 'Request for advice', on: '2026-11-13', action: 'Condition and advisory' }
  ];
  // The answer to "Will this comment need a condition or an advisory?" on each
  // comment, in the order they arrive, as the live case.
  var COMMENT_ACTIONS = ['Condition', 'Condition', 'Condition', 'Condition', 'None', 'None', 'Condition',
    'Advisory', 'None', 'Advisory', 'Advisory', 'Condition', 'None'];
  var COMMENTS = [
    ['Helen Treloar', 2], ['Sue Batten', 3], ['Alan Pascoe', 4], ['Mark Jenkins', 5], ['Brian Edwards', 6],
    ['Ian Coombe', 7], ['Gill Penrose', 9], ['Jo Whitfield', 10], ['Pauline Stacey', 11], ['Rachel Moyle', 12],
    ['Tony Hughes', 14], ['Sam Rowe', 16], ['Liam Carter', 18]
  ].map(function (c, i) { return { id: 'c' + i, name: c[0], received: addDays(STARTED, c[1]), seq: i, action: COMMENT_ACTIONS[i] }; });

  // "Today", the closing date now, and which positions are recorded: the
  // consultees by id and the first N comments to arrive.
  var SCENARIOS = {
    started: { today: '2026-11-11', closing: CLOSING, consultees: [], comments: 0 },
    'coming-in': { today: '2026-11-19', closing: CLOSING, consultees: ['bude-mca', 'bude-mmo'], comments: 4 },
    passed: { today: '2026-11-26', closing: CLOSING, consultees: ['bude-mca', 'bude-mmo', 'bude-ea'], comments: 10 },
    extended: { today: '2026-11-26', closing: EXTENDED_TO, consultees: ['bude-mca', 'bude-mmo', 'bude-ea'], comments: 10 },
    done: { today: '2026-12-02', closing: EXTENDED_TO, consultees: ['bude-mca', 'bude-mmo', 'bude-ea', 'bude-ifca'], comments: 13, done: true }
  };

  var AZ = ['A to Z', 'Z to A'];
  var DATES = ['Old to new', 'New to old'];
  var GRIDS = {
    consultees: {
      columns: [
        { key: 'name', label: 'Consultee', sort: AZ, link: true, tip: true },
        { key: 'type', label: 'Consultation type', sort: AZ },
        { key: 'status', label: 'Response status', sort: AZ },
        { key: 'received', label: 'Date responded', sort: DATES, date: true },
        { key: 'action', label: 'Condition or advisory', sort: AZ },
        { key: 'review', label: 'Your position', sort: AZ }
      ],
      sort: { key: 'name', dir: 1 }
    },
    comments: {
      columns: [
        { key: 'name', label: 'Name', sort: AZ, link: true, tip: true },
        { key: 'received', label: 'Date received', sort: DATES, date: true },
        { key: 'action', label: 'Condition or advisory', sort: AZ },
        { key: 'review', label: 'Your position', sort: AZ }
      ],
      sort: { key: 'received', dir: 1 }
    }
  };

  var byId = function (id) { return document.getElementById(id); };
  var bar = byId('scenarios');
  var LOCK = '<svg class="lock" viewBox="0 0 20 20" aria-label="Read-only" role="img"><path d="M6.5 8V6a3.5 3.5 0 0 1 7 0v2M5 8h10v9H5z" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>';
  var CHEVRON = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>';
  var s;

  function parse(iso) { var p = iso.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function addDays(isoDate, days) { var d = parse(isoDate); d.setDate(d.getDate() + days); return iso(d); }
  function show(isoDate) { var p = isoDate.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function esc(text) {
    return String(text).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  // As the live task: a consultee can't respond after the closing date, and
  // anyone still waiting once it has passed did not respond.
  function statusOf(c) {
    if (c.notified) return 'No response needed';
    if (c.on <= s.today && c.on <= s.closing) return 'Responded';
    return s.today > s.closing ? 'Did not respond' : 'Awaiting response';
  }

  function consulteeRows() {
    return CONSULTEES.map(function (c) {
      var responded = statusOf(c) === 'Responded';
      var recorded = responded && s.consultees.indexOf(c.id) > -1;
      return {
        id: c.id, name: c.name, type: c.type, status: statusOf(c),
        received: responded ? c.on : '',
        action: recorded ? c.action : '',
        review: responded ? (recorded ? 'Recorded' : 'Not recorded') : ''
      };
    });
  }

  function commentRows() {
    return COMMENTS.filter(function (c) { return c.received <= s.today; }).map(function (c) {
      var recorded = c.seq < s.comments;
      return { id: c.id, name: c.name, received: c.received, action: recorded ? c.action : '', review: recorded ? 'Recorded' : 'Not recorded' };
    });
  }

  function row(label, value, opts) {
    opts = opts || {};
    return '<div class="row"><div class="label">' + label + '</div><div class="deco">' + (opts.required ? '<span class="req" aria-label="Required">*</span>' : '') + LOCK + '</div>' +
      '<div class="fields"><div class="value' + (opts.multiline ? ' multiline' : '') + '"' + (opts.preWrap ? ' style="white-space: pre-wrap"' : '') + '>' + esc(value) + '</div></div></div>';
  }

  // Dates on the left, counts on the right. Original consultee closing date
  // only shows once the closing date has been extended.
  function drawOverview() {
    var consultees = CONSULTEES.map(function (c) { return { type: c.type, status: statusOf(c) }; });
    function count(type, withMissed) {
      var list = consultees.filter(function (c) { return c.type === type; });
      var responded = list.filter(function (c) { return c.status === 'Responded'; }).length;
      var missed = withMissed ? list.filter(function (c) { return c.status === 'Did not respond'; }).length : 0;
      return responded + ' of ' + list.length + ' responded' + (missed ? ', ' + missed + ' did not respond' : '');
    }
    var extended = s.closing !== CLOSING;
    byId('overview').innerHTML =
      '<div class="stack">' +
        row('Consultation started', show(STARTED)) +
        (extended ? row('Original consultee closing date', show(CLOSING)) : '') +
        row('Consultee closing date', show(s.closing)) +
        row('Public comments close', show(COMMENTS_CLOSE)) +
      '</div><div class="stack">' +
        row('Requests for advice', count('Request for advice', true)) +
        row('Application notifications', count('Application notification', false)) +
        row('Public comments', commentRows().length + ' received') +
      '</div>';
  }

  function sorted(grid, rows) {
    var key = grid.sort.key, dir = grid.sort.dir;
    return rows.slice().sort(function (a, b) {
      return String(a[key]).localeCompare(String(b[key])) * dir || a.name.localeCompare(b.name);
    });
  }

  function drawGrid(name) {
    var grid = GRIDS[name];
    var rows = sorted(grid, name === 'consultees' ? consulteeRows() : commentRows());
    byId(name + '-head').innerHTML = grid.columns.map(function (c) {
      var arrow = grid.sort.key === c.key ? (grid.sort.dir === 1 ? ' ↑' : ' ↓') : '';
      return '<th class="col"><button type="button" class="hmenu" data-grid="' + name + '" data-col="' + c.key + '" aria-haspopup="menu">' + c.label + arrow + CHEVRON + '</button></th>';
    }).join('');
    byId(name + '-rows').innerHTML = rows.map(function (r) {
      return '<tr data-id="' + r.id + '">' + grid.columns.map(function (c) {
        var value = r[c.key] ? (c.date ? show(r[c.key]) : esc(r[c.key])) : '<span class="empty-value">---</span>';
        if (c.link) value = '<button type="button" class="cell-link" data-open="' + r.id + '">' + value + '</button>';
        return '<td class="cell" tabindex="0"' + (c.tip ? ' data-tip' : '') + '>' + value + '</td>';
      }).join('') + '</tr>';
    }).join('');
    var empty = byId(name + '-empty');
    if (empty) empty.hidden = rows.length > 0;
    byId(name + '-count').textContent = 'Rows: ' + rows.length;
  }

  function setSaved(saved) { byId('title').querySelector('span').textContent = saved ? '- Saved' : '- Unsaved'; }

  function render() {
    var scenario = bar.querySelector('input[name="scenario"]:checked').value;
    s = SCENARIOS[scenario];
    history.replaceState(null, '', '#' + scenario);
    byId('done-note').hidden = !s.done;
    byId('done-note-text').textContent = s.done ? 'This task was marked as complete on ' + show(s.today) + '.' : '';
    var complete = byId('complete');
    complete.checked = Boolean(s.done);
    complete.disabled = Boolean(s.done);
    byId('complete-deco').innerHTML = s.done ? LOCK : '';
    setSaved(true);
    drawOverview();
    drawGrid('consultees');
    drawGrid('comments');
    showTask();
  }

  // Cornwall IFCA's Consultee record, full page. Until it responds there is
  // nothing to record; once the task is Done, everything on it is locked.
  function openIfca() {
    var status = statusOf(IFCA);
    var responded = status === 'Responded';
    byId('rec-title').innerHTML = esc(IFCA.name) + ' <span>- Saved</span>';
    var note = status === 'Did not respond'
      ? 'This consultee did not respond by the consultee closing date of ' + show(s.closing) + '. There is no position to record.'
      : status === 'Awaiting response' ? 'You can record your position once the consultee responds.' : '';
    byId('rec-note').hidden = !note;
    byId('rec-note').className = 'notification info';
    byId('rec-note-text').textContent = note;
    byId('rec-response').innerHTML =
      row('Consultation type', IFCA.type) +
      row('Advice requested', IFCA.asked, { preWrap: true }) +
      row('Response status', status) +
      (responded ? row('Responded by', IFCA.by) + row('Date responded', show(IFCA.on)) +
        row('Response', IFCA.response.join('\n\n'), { multiline: true, preWrap: true }) : '');
    byId('rec-position-card').hidden = !responded;
    byId('rec-position').innerHTML = responded
      ? row('What is your position on this response?', IFCA.position, { required: true, multiline: true, preWrap: true }) +
        row('Will this response need a condition or an advisory?', IFCA.action, { required: true })
      : '';
    byId('task-view').hidden = true;
    byId('record-view').hidden = false;
    window.scrollTo(0, 0);
  }
  function showTask() {
    byId('record-view').hidden = true;
    byId('task-view').hidden = false;
  }

  // Column header menus: sort only in the mockup (filter is on the real grids).
  function closeMenus() {
    Object.keys(GRIDS).forEach(function (name) { byId(name + '-menu').hidden = true; });
  }
  function openMenu(button) {
    var name = button.dataset.grid;
    var col = GRIDS[name].columns.filter(function (c) { return c.key === button.dataset.col; })[0];
    var menu = byId(name + '-menu');
    menu.innerHTML = '<button type="button" role="menuitem" data-sort="1">' + col.sort[0] + '</button>' +
      '<button type="button" role="menuitem" data-sort="-1">' + col.sort[1] + '</button>';
    menu.dataset.col = col.key;
    var card = button.closest('.card').getBoundingClientRect();
    var r = button.getBoundingClientRect();
    menu.style.left = (r.left - card.left) + 'px';
    menu.style.top = (r.bottom - card.top + 4) + 'px';
    menu.hidden = false;
  }

  Object.keys(GRIDS).forEach(function (name) {
    var card = byId(name + '-rows').closest('.card');
    var menu = byId(name + '-menu');
    card.addEventListener('click', function (ev) {
      var sortItem = ev.target.closest('[data-sort]');
      if (sortItem) {
        GRIDS[name].sort = { key: menu.dataset.col, dir: +sortItem.dataset.sort };
        closeMenus();
        return drawGrid(name);
      }
      var head = ev.target.closest('.hmenu');
      if (head) {
        var wasOpen = !menu.hidden && menu.dataset.col === head.dataset.col;
        closeMenus();
        return wasOpen ? null : openMenu(head);
      }
      closeMenus();
      var link = ev.target.closest('[data-open]');
      if (link && link.dataset.open === IFCA.id) openIfca();
    });
    // Double-clicking a row opens its record, as in D365.
    byId(name + '-rows').addEventListener('dblclick', function (ev) {
      if (ev.target.closest('button')) return;
      var tr = ev.target.closest('tr[data-id]');
      if (tr && tr.dataset.id === IFCA.id) openIfca();
    });
  });

  // A tooltip below a cut-off name, after 300ms, only when it is cut off
  // (as TruncatedCell.tsx). Not the native title, which would always show.
  var tip = byId('tip'), tipTimer;
  document.addEventListener('mouseover', function (ev) {
    var cell = ev.target.closest && ev.target.closest('[data-tip]');
    if (!cell || cell.scrollWidth <= cell.clientWidth) return;
    clearTimeout(tipTimer);
    tipTimer = setTimeout(function () {
      tip.textContent = cell.textContent;
      var r = cell.getBoundingClientRect();
      tip.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 368)) + 'px';
      tip.style.top = (r.bottom + window.scrollY + 4) + 'px';
      tip.hidden = false;
    }, 300);
  });
  document.addEventListener('mouseout', function (ev) {
    if (ev.target.closest && ev.target.closest('[data-tip]')) { clearTimeout(tipTimer); tip.hidden = true; }
  });

  byId('complete').addEventListener('change', function () { setSaved(false); });
  byId('rec-back').addEventListener('click', showTask);
  byId('rec-save').addEventListener('click', showTask);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenus(); });

  function fromHash() {
    var radio = bar.querySelector('input[value="' + location.hash.slice(1) + '"]');
    if (radio) radio.checked = true;
    render();
  }
  bar.addEventListener('change', render);
  window.addEventListener('hashchange', fromHash);
  fromHash();
})();
