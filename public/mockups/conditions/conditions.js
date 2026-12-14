// DESIGN EXPLORATION — Draft conditions and advisories, for MLA/2026/10016
// (Bude). The first look at ML-1817 (Conditions, advisories and returns),
// drawn from what the ticket and the TB2 flow say so far. The task opens
// once Record decision says the case officer intends to grant.
//
// Kept simple on purpose: one page per condition, with nothing to save first.
// What it shows, all as native D365 records and fields:
// - Consultee responses: every response with its status, its Condition or
//   advisory flag and how many conditions are linked to it. Opening one shows
//   the response and position read-only, with the flag editable until the
//   decision is issued, and the conditions that address it. The case officer
//   links conditions to a response there (OOB Add existing on an N:N
//   subgrid). The response is already saved, so there's no save-first step,
//   and a condition can address any number of responses.
// - Conditions: a Condition record per condition: number, title, wording and
//   whether it needs a return. If it does, a business rule shows the return's
//   category, priority and target date on the same form. The return itself
//   is made when the decision is issued.
// - Advisories: one multiple lines of text field, for the decision letter.
//
// Two scenarios on the bar. Views are picked by the hash
// (#drafted/condition-c1) so the browser's back button works. Nothing is kept:
// switching the bar or reloading starts again.
(function () {
  var CASE_REF = 'MLA/2026/10016';
  var STARTED = '2026-11-02';
  var FLAGS = ['Condition', 'Advisory', 'Condition and advisory', 'None'];
  var CATEGORIES = ['Notification', 'Information', 'Disposal approval - MMO', 'Approval - external consultation'];
  var PRIORITIES = ['Very low', 'Low', 'Medium', 'High', 'Very high'];

  // The positions recorded on Review consultation responses, as on the Bude case.
  var POSITIONS = {
    'bude-ea': 'We agree with the objection. We will ask the applicant for a pollution prevention plan covering surface water, concrete and cement washout, refuelling and plant on the beach. If it is acceptable we will make it a condition, with the works finished before the bathing season starts on 15 May 2027.',
    'bude-mmo': 'We agree. We will add conditions to keep the slipway clear, with a marshal when plant is moving, and to check that no concrete or steel is left on the beach when the works are finished.',
    'bude-mca': 'We agree with telling the UK Hydrographic Office and issuing a local notice to mariners, and will add these. We do not think a lit marker is needed at this height and have contacted the Maritime and Coastguard Agency to discuss it.',
    'bude-ifca': 'No objection. We will add an advisory to keep the slipway clear when the crab and lobster boats are launching or landing, and to put up a notice for bait diggers.'
  };
  var START_FLAGS = { 'bude-ea': 'Condition', 'bude-mmo': 'Condition', 'bude-mca': 'Condition and advisory', 'bude-ifca': 'Advisory' };

  function cond(id, title, wording, responses, needsReturn, ret) {
    return { id: id, title: title, wording: wording, responses: responses, needsReturn: needsReturn, ret: ret || { category: '', priority: '', target: '' } };
  }
  var DRAFTED = [
    cond('c1', 'Pollution prevention plan', 'The licence holder must submit a pollution prevention plan to the MMO for approval at least 4 weeks before the licensed activities begin. The plan must cover the management of surface water, concrete and cement washout, refuelling, and where plant is kept on the beach. The licensed activities must be carried out in line with the approved plan.', ['bude-ea'], 'Yes', { category: 'Approval - external consultation', priority: 'High', target: '2027-01-11' }),
    cond('c2', 'Timing of works', 'The licensed activities must be completed before 15 May 2027, the start of the bathing season.', ['bude-ea'], 'No'),
    cond('c3', 'Working hours', 'The hydraulic breaker must only be used between 8am and 6pm, Monday to Friday. No licensed activities may take place at weekends.', [], 'No'),
    cond('c4', 'Access to the slipway', 'The licence holder must keep the Summerleaze slipway open to people on foot throughout the works, with a marshal present whenever plant is moving on or near the slipway.', ['bude-mmo'], 'No'),
    cond('c5', 'Notice to mariners', 'The licence holder must make sure a local notice to mariners is issued at least 14 days before the licensed activities begin, and must tell the UK Hydrographic Office when the works start and finish.', ['bude-mca'], 'Yes', { category: 'Notification', priority: 'Very low', target: '2027-02-15' }),
    cond('c6', 'Completion report', 'Within 10 days of completing the licensed activities, the licence holder must confirm to the MMO in writing that no concrete, steel or other materials have been left on the beach.', ['bude-mmo'], 'Yes')
  ];
  var DRAFTED_ADVISORIES = 'Cornwall Inshore Fisheries and Conservation Authority advises that you keep the slipway clear when crab and lobster boats are launching or landing, and put up a notice to tell bait diggers about the works.\n\nThe Maritime and Coastguard Agency advises that you contact them if the height of the repaired outfall will differ from the height in your application.';

  var SCENARIOS = { 'to-do': { conditions: [], advisories: '' }, drafted: { conditions: DRAFTED, advisories: DRAFTED_ADVISORIES } };

  // Columns. Choice columns sort A to Z, dates by date.
  var AZ = ['A to Z', 'Z to A'], NUM = ['Smallest to largest', 'Largest to smallest'], DATE = ['Older to Newer', 'Newer to Older'];
  var COLUMNS = {
    responses: [
      { key: 'name', label: 'Consultee', width: 280, link: true, sort: AZ },
      { key: 'status', label: 'Response status', width: 180, sort: AZ },
      { key: 'flag', label: 'Condition or advisory', width: 200, sort: AZ },
      // A rollup column in D365: it counts the linked conditions on a schedule, not straight away.
      { key: 'count', label: 'Linked conditions', width: 150, sort: NUM },
      { key: 'position', label: 'Your position', sort: AZ }
    ],
    conditions: [
      { key: 'number', label: 'Number', width: 100, sort: NUM },
      { key: 'name', label: 'Title', width: 280, link: true, sort: AZ },
      // A rollup column, as Linked conditions is.
      { key: 'linked', label: 'Linked responses', width: 160, sort: NUM },
      { key: 'needsReturn', label: 'Needs a return', width: 150, sort: AZ },
      { key: 'target', label: 'Return target date', date: true, sort: DATE }
    ],
    'resp-conditions': [
      { key: 'number', label: 'Number', width: 100, sort: NUM },
      { key: 'name', label: 'Title', link: true, sort: AZ }
    ]
  };

  var byId = function (id) { return document.getElementById(id); };
  var bar = byId('scenarios'), view = byId('view'), overlay = byId('overlay');
  var data = { consultees: [] };
  var state, scenarioName, nextId = 100;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function addDays(iso, days) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); }
  function show(iso) { if (!iso) return '---'; var p = iso.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }

  var LOCK = '<svg class="lock" viewBox="0 0 20 20" aria-label="Read-only" role="img"><path d="M6.5 8V6a3.5 3.5 0 0 1 7 0v2M5 8h10v9H5z" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>';
  var REQ = '<span class="req" aria-label="Required">*</span>';
  var CHEVRON = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>';
  var TICK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.6l4.6-5"/></svg>';
  var BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5l-7 7 7 7M7 12h14"/></svg>';
  var POPOUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 4h7v7m0-7L10 14M10 5H4v15h15v-6"/></svg>';
  var SAVE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/></svg>';
  var PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  var EDIT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19h4L19 9l-4-4L5 15zM13 7l4 4"/></svg>';
  var BIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>';
  var GRID = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14"/></svg>';

  // ---------------------------------------------------------------- records

  function consultee(id) { return data.consultees.filter(function (c) { return c.id === id; })[0]; }
  function condition(id) { return state.conditions.filter(function (c) { return c.id === id; })[0]; }
  // Conditions are numbered automatically, in the order they were added.
  function numberOf(c) { return state.conditions.indexOf(c) + 1; }
  function responded(c) { return c.status !== 'No response needed'; }

  var ROWS = {
    responses: function () {
      return data.consultees.map(function (c) {
        var count = state.conditions.filter(function (k) { return k.responses.indexOf(c.id) > -1; }).length;
        return {
          id: c.id, name: c.name, status: responded(c) ? 'Responded' : c.status,
          flag: responded(c) ? state.flags[c.id] || '---' : '---', count: count, position: POSITIONS[c.id] || '---'
        };
      });
    },
    conditions: function () {
      return state.conditions.map(function (c) {
        return {
          id: c.id, number: numberOf(c), name: c.title, linked: c.responses.length,
          needsReturn: c.needsReturn || '---', target: c.needsReturn === 'Yes' ? c.ret.target : ''
        };
      });
    },
    'resp-conditions': function () {
      return state.conditions.filter(function (c) { return c.responses.indexOf(current.id) > -1; })
        .map(function (c) { return { id: c.id, number: numberOf(c), name: c.title }; });
    }
  };

  // ---------------------------------------------------------------- subgrid

  // A D365 read-only subgrid drawn in HTML, following the grid conventions:
  // select column (where the grid has commands), row and cell hover, click a
  // row to select it, the primary column's link or a double-click opens the
  // record, header sort menu, a tooltip on cut-off cells, the empty state and
  // a Rows / Selected footer.
  var SELECTABLE = { conditions: true, 'resp-conditions': true };

  function gridState(id, sortKey) {
    if (!state.grids[id]) state.grids[id] = { sort: { key: sortKey, dir: 1 }, selected: [] };
    return state.grids[id];
  }
  function sorted(id, rows) {
    var g = state.grids[id], key = g.sort.key, dir = g.sort.dir;
    return rows.slice().sort(function (a, b) {
      var x = a[key], y = b[key];
      if (typeof x === 'number') return (x - y) * dir;
      return String(x || '~').localeCompare(String(y || '~'), undefined, { numeric: true }) * dir;
    });
  }
  function gridHtml(id, label, rows, sortKey) {
    var columns = COLUMNS[id], grid = gridState(id, sortKey), selectable = SELECTABLE[id];
    var ids = rows.map(function (r) { return r.id; });
    grid.selected = grid.selected.filter(function (s) { return ids.indexOf(s) > -1; });
    var shown = sorted(id, rows);
    var all = shown.length > 0 && shown.every(function (r) { return grid.selected.indexOf(r.id) > -1; });
    var headState = all ? 'true' : grid.selected.length ? 'mixed' : 'false';
    var minWidth = (selectable ? 44 : 0) + columns.reduce(function (sum, c) { return sum + (c.width || 240); }, 0);
    var html = '<div class="subgrid-wrap"><table class="grid" data-grid="' + id + '" aria-label="' + label + '" style="min-width:' + minWidth + 'px">' +
      '<colgroup>' + (selectable ? '<col style="width:44px">' : '') + columns.map(function (c) { return '<col' + (c.width ? ' style="width:' + c.width + 'px"' : '') + '>'; }).join('') + '</colgroup>' +
      '<thead><tr>' + (selectable ? '<th class="select"><button type="button" class="gcheck" role="checkbox" aria-checked="' + headState + '" aria-label="Select all" data-select-all>' + TICK + '</button></th>' : '') +
      columns.map(function (c) {
        var arrow = grid.sort.key === c.key ? (grid.sort.dir === 1 ? ' ↑' : ' ↓') : '';
        return '<th class="col"><button type="button" class="hmenu" data-col="' + c.key + '" aria-haspopup="menu">' + c.label + arrow + CHEVRON + '</button></th>';
      }).join('') + '</tr></thead><tbody>' +
      shown.map(function (r) {
        var on = grid.selected.indexOf(r.id) > -1;
        return '<tr data-id="' + r.id + '"' + (on ? ' class="selected"' : '') + '>' +
          (selectable ? '<td class="select"><button type="button" class="gcheck" role="checkbox" aria-checked="' + on + '" aria-label="Select ' + esc(r.name) + '" data-select="' + r.id + '">' + TICK + '</button></td>' : '') +
          columns.map(function (c) {
            var v = c.date ? show(r[c.key]) : esc(r[c.key]);
            return '<td class="cell" tabindex="0" data-tip>' + (c.link ? '<button type="button" class="cell-link" data-open="' + r.id + '">' + v + '</button>' : v) + '</td>';
          }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
    if (!shown.length) html += '<div class="empty"><div class="empty-disc">' + GRID + '</div><span>We didn\'t find anything to show here</span></div>';
    return html + '<div class="grid-footer"><span>Rows: ' + shown.length + '</span>' + (grid.selected.length ? '<span>Selected: ' + grid.selected.length + '</span>' : '') + '</div>';
  }

  // A subgrid's own command bar, right-aligned above it: the create command
  // with nothing selected, then Edit and Remove with rows selected.
  function subgridHead(title, id, create) {
    var selected = (state.grids[id] || { selected: [] }).selected.length;
    var cmds = '';
    if (id === 'conditions') {
      cmds = selected ? (selected === 1 ? cmd('edit', EDIT, 'Edit') : '') + cmd('remove', BIN, 'Remove') : cmd('add', PLUS, create);
    } else if (create) {
      cmds = selected ? cmd('unlink', BIN, 'Remove') : cmd('link', PLUS, create);
    }
    return '<div class="subgrid-head"><h2>' + title + '</h2><div class="subgrid-commands" data-commands="' + id + '">' + cmds + '</div></div>';
  }
  function cmd(name, icon, label) { return '<button class="command live" type="button" data-cmd="' + name + '">' + icon + label + '</button>'; }

  // ---------------------------------------------------------------- views

  function commands() {
    return '<div class="commands" role="toolbar" aria-label="Commands">' +
      '<button class="command live" type="button" data-back aria-label="Back">' + BACK + '</button>' +
      '<button class="command" type="button" aria-label="Open in new window, illustration only">' + POPOUT + '</button>' +
      '<span class="divider"></span>' +
      '<button class="command live" type="button" data-save>' + SAVE + 'Save and close</button></div>';
  }
  function errorBar() { return '<div class="notification" id="error" role="alert" hidden><span class="notification-icon" aria-hidden="true">✕</span><span id="error-text"></span></div>'; }
  function header(title, entity) {
    return '<section class="card record"><h1>' + esc(title) + ' <span data-save-state>- ' + (current.dirty ? 'Unsaved' : 'Saved') + '</span></h1><div>' + entity + '</div></section>';
  }
  function row(label, deco, field) {
    return '<div class="row"><div class="label">' + label + '</div><div class="deco">' + deco + '</div><div class="fields">' + field + '</div></div>';
  }
  function value(text, multiline) { return '<div class="value' + (multiline ? ' multiline' : '') + '" style="white-space:pre-wrap">' + esc(text) + '</div>'; }
  function choice(name, label, options, selected) {
    return '<select class="choice" name="' + name + '" aria-label="' + esc(label) + '"><option value="">---</option>' +
      options.map(function (o) { return '<option' + (o === selected ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
  }

  // The task: consultee responses, conditions, advisories.
  function taskView() {
    view.innerHTML = commands() + header('Draft conditions and advisories', 'Task') +
      '<section class="card">' + subgridHead('Consultee responses', 'responses') +
      '<p class="intro">Once you have added your conditions, open each response that needs a condition and link it to the conditions that address it. ' +
      'You can also change whether a response needs a condition or an advisory until the decision is issued.</p>' +
      gridHtml('responses', 'Consultee responses', ROWS.responses(), 'name') + '</section>' +
      '<section class="card">' + subgridHead('Conditions', 'conditions', 'Add condition') +
      '<p class="intro">Add a condition for each thing the licence holder must do. Then link each condition to the responses it addresses, from the response.</p>' +
      gridHtml('conditions', 'Conditions', ROWS.conditions(), 'number') + '</section>' +
      '<section class="card"><h2>Advisories</h2><div class="stack">' +
      row('Advisories', '', '<textarea class="text" name="advisories" rows="8" aria-label="Advisories">' + esc(state.advisories) + '</textarea><div class="field-hint">These go in the decision letter under other matters. They are not part of the licence.</div>') +
      '</div></section>' +
      '<section class="card"><h2>Complete task</h2>' +
      row('Select to mark the task as complete', '', '<input class="check" name="complete" type="checkbox"' + (state.complete ? ' checked' : '') + '>') + '</section>';
  }

  // A Condition record's main form: everything on one page. When the
  // licence holder needs to send a return, a business rule shows the
  // return's fields and makes them required.
  function conditionView() {
    var c = current.record, isNew = !condition(c.id), RQ = 'Does the licence holder need to send a return for this condition?';
    view.innerHTML = errorBar() + commands() +
      header(isNew ? 'New condition' : c.title, 'Condition') +
      '<section class="card"><h2>Condition</h2><div class="stack">' +
      row('Number', LOCK, value(isNew ? '---' : numberOf(condition(c.id)))) +
      row('Title', REQ, '<input class="line" name="title" aria-label="Title" value="' + esc(c.title) + '">') +
      row('Condition wording', REQ, '<textarea class="text" name="wording" rows="6" aria-label="Condition wording">' + esc(c.wording) + '</textarea>') +
      row(RQ, REQ, choice('needsReturn', RQ, ['Yes', 'No'], c.needsReturn)) +
      (c.needsReturn === 'Yes'
        ? row('Return category', REQ, choice('category', 'Return category', CATEGORIES, c.ret.category)) +
          row('Return priority', REQ, choice('priority', 'Return priority', PRIORITIES, c.ret.priority)) +
          row('Return target date', REQ, '<input class="date" type="date" name="target" aria-label="Return target date" value="' + esc(c.ret.target) + '">')
        : '') +
      '</div></section>';
  }

  // A Consultee record's form opened from this task: the response and the
  // position are read-only, and the flag can still be changed.
  function responseView() {
    var c = consultee(current.id), canFlag = responded(c);
    view.innerHTML = errorBar() + commands() + header(c.name, 'Consultee response') +
      '<section class="card"><h2>Response</h2><div class="stack">' +
      row('Consultation type', LOCK, value(c.type)) +
      row('Response status', LOCK, value(canFlag ? 'Responded' : c.status)) +
      (canFlag ? row('Responded by', LOCK, value(c.by)) + row('Date responded', LOCK, value(show(c.received))) + row('Response', LOCK, value(c.response.join('\n\n'), true)) : '') +
      '</div></section>' +
      (canFlag ? '<section class="card"><h2>Your position</h2><div class="stack">' +
        row('What is your position on this response?', LOCK, value(POSITIONS[c.id], true)) +
        row('Will this response need a condition or an advisory?', REQ, choice('flag', 'Will this response need a condition or an advisory?', FLAGS, current.flag != null ? current.flag : state.flags[c.id]) +
          '<div class="field-hint">You can change this until the decision is issued.</div>') +
        '</div></section>' : '') +
      '<section class="card">' + subgridHead('Conditions that address this response', 'resp-conditions', canFlag ? 'Add existing condition' : '') +
      (canFlag ? '<p class="intro">Add the conditions that address this response. To write a new condition, go back to the task.</p>' : '') +
      gridHtml('resp-conditions', 'Conditions that address this response', ROWS['resp-conditions'](), 'number') + '</section>';
  }


  // ---------------------------------------------------------------- routing

  // #scenario, #scenario/condition-ID (or condition-new), #scenario/response-ID
  function parseHash() {
    var parts = location.hash.slice(1).split('/');
    var scenario = SCENARIOS[parts[0]] ? parts[0] : 'to-do';
    var m = /^(condition|response)-(.+)$/.exec(parts[1] || '');
    return { scenario: scenario, kind: m ? m[1] : 'task', id: m ? m[2] : null };
  }
  function go(hash) { location.hash = hash; }
  function taskHash() { return scenarioName; }

  function reset(scenario) {
    scenarioName = scenario;
    var s = SCENARIOS[scenario];
    state = {
      grids: {},
      flags: Object.assign({}, START_FLAGS),
      conditions: s.conditions.map(function (c) { return Object.assign({}, c, { ret: Object.assign({}, c.ret) }); }),
      advisories: s.advisories,
      complete: false
    };
    bar.querySelector('input[value="' + scenario + '"]').checked = true;
  }

  var current = {};
  function route() {
    var h = parseHash();
    if (h.scenario !== scenarioName) reset(h.scenario);
    closeSortMenu();
    closeOverlay();
    clearTimeout(tipTimer);
    tip.hidden = true;
    current = { kind: h.kind, id: h.id, dirty: false };
    if (h.kind === 'condition') {
      var c = h.id === 'new' ? null : condition(h.id);
      if (h.id !== 'new' && !c) return go(taskHash());
      // Links are kept on the condition itself (OOB associate saves them straight away).
      current.record = c ? Object.assign({}, c, { ret: Object.assign({}, c.ret) }) : { id: 'c' + (nextId++), title: '', wording: '', responses: [], needsReturn: '', ret: { category: '', priority: '', target: '' } };
      current.dirty = !c;
      conditionView();
    } else if (h.kind === 'response' && consultee(h.id)) {
      state.grids['resp-conditions'] = null;
      responseView();
    } else {
      current.kind = 'task';
      taskView();
    }
    view.dataset.view = current.kind;
    window.scrollTo(0, 0);
  }
  function redraw() {
    var y = window.scrollY;
    ({ task: taskView, condition: conditionView, response: responseView })[current.kind]();
    window.scrollTo(0, y);
  }

  // ---------------------------------------------------------------- forms

  function field(name) { return view.querySelector('[name="' + name + '"]'); }
  function markUnsaved() { current.dirty = true; var s = view.querySelector('[data-save-state]'); if (s) s.textContent = '- Unsaved'; }

  // OOB required-field check: the fields left empty, then the standard message.
  function check(fields) {
    var missing = fields.filter(function (f) {
      var el = field(f[0]), empty = !el.value.trim();
      el.classList.toggle('invalid', empty);
      return empty;
    }).map(function (f) { return f[1]; });
    byId('error').hidden = missing.length === 0;
    byId('error-text').textContent = missing.length ? missing.join(', ') + ' : Required fields must be filled in.' : '';
    return missing.length === 0;
  }

  // Returns true once saved.
  function save() {
    if (current.kind === 'task') {
      state.advisories = field('advisories').value;
      state.complete = field('complete').checked;
      return true;
    }
    if (current.kind === 'condition') {
      var required = [['title', 'Title'], ['wording', 'Condition wording'], ['needsReturn', 'Return needed']];
      if (field('category')) required = required.concat([['category', 'Return category'], ['priority', 'Return priority'], ['target', 'Return target date']]);
      if (!check(required)) return false;
      keepConditionFields();
      var r = current.record, existing = condition(r.id);
      r.title = r.title.trim();
      r.wording = r.wording.trim();
      if (r.needsReturn !== 'Yes') r.ret = { category: '', priority: '', target: '' };
      if (existing) Object.assign(existing, r); else state.conditions.push(r);
      return true;
    }
    if (current.kind === 'response') {
      if (field('flag')) {
        if (!check([['flag', 'Condition or advisory']])) return false;
        state.flags[current.id] = field('flag').value;
      }
      return true;
    }
  }
  function leave() {
    if (current.kind === 'task') { location.href = '../index.html'; return; }
    // Back to wherever the record was opened from, as in D365.
    if (depth > 0) { depth -= 2; history.back(); } else go(taskHash());
  }

  // ---------------------------------------------------------------- overlays

  function closeOverlay() { overlay.innerHTML = ''; }

  // OOB Add existing: the Lookup records pane, with a search box and a list
  // of conditions to tick. Conditions already linked can't be picked again.
  function openLookup() {
    var responseId = current.id;
    overlay.innerHTML = '<div class="scrim" data-close></div><div class="pane" role="dialog" aria-modal="true" aria-labelledby="pane-title">' +
      '<div class="pane-head"><h2 id="pane-title">Lookup records</h2><button class="pane-close" type="button" aria-label="Close" data-close>✕</button></div>' +
      '<div class="pane-body"><div class="label-above">Look for Conditions</div>' +
      '<input class="search" type="search" placeholder="Search" aria-label="Search" data-search>' +
      (state.conditions.length ? state.conditions.map(function (c) {
        var done = c.responses.indexOf(responseId) > -1;
        var detail = c.wording.length > 110 ? c.wording.slice(0, 110) + '…' : c.wording;
        return '<label class="result' + (done ? ' linked' : '') + '" data-name="' + esc((c.title + ' ' + c.wording).toLowerCase()) + '"><input type="checkbox" value="' + c.id + '"' + (done ? ' checked disabled' : '') + '><span>' + numberOf(c) + ' ' + esc(c.title) + '<small>' + esc(detail) + '</small></span></label>';
      }).join('') : '<p class="pane-empty">No conditions yet. Add them on the task first.</p>') + '</div>' +
      '<div class="pane-foot"><button class="btn primary" type="button" data-add disabled>Add</button><button class="btn" type="button" data-close>Cancel</button></div></div>';
    var pane = overlay.querySelector('.pane');
    pane.querySelector('[data-search]').focus();
    pane.addEventListener('input', function (ev) {
      if (ev.target.matches('[data-search]')) {
        var q = ev.target.value.toLowerCase();
        pane.querySelectorAll('.result').forEach(function (r) { r.hidden = q && r.dataset.name.indexOf(q) === -1; });
      }
      pane.querySelector('[data-add]').disabled = !pane.querySelector('input[type=checkbox]:checked:not(:disabled)');
    });
    pane.querySelector('[data-add]').addEventListener('click', function () {
      pane.querySelectorAll('input[type=checkbox]:checked:not(:disabled)').forEach(function (b) { condition(b.value).responses.push(responseId); });
      closeOverlay();
      redraw();
    });
  }

  // OOB confirmation, with Delete relabelled Remove.
  function confirmDialog(title, text, onYes) {
    keepResponseFields();
    overlay.innerHTML = '<div class="scrim"></div><div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title">' +
      '<h2 id="dlg-title">' + title + '</h2><p>' + text + '</p>' +
      '<div class="dialog-foot"><button class="btn primary" type="button" data-yes>Remove</button><button class="btn" type="button" data-close>Cancel</button></div></div>';
    overlay.querySelector('[data-yes]').addEventListener('click', function () { closeOverlay(); onYes(); redraw(); });
    overlay.querySelector('[data-yes]').focus();
  }
  overlay.addEventListener('click', function (ev) { if (ev.target.closest('[data-close]')) closeOverlay(); });

  function runCommand(name, gridId) {
    var grid = state.grids[gridId] || { selected: [] };
    var sel = grid.selected;
    if (gridId === 'conditions') {
      if (name === 'add') return go(scenarioName + '/condition-new');
      if (name === 'edit') return openRow(gridId, sel[0]);
      if (name === 'remove') {
        var n = sel.length;
        return confirmDialog(n === 1 ? 'Remove this condition?' : 'Remove ' + n + ' conditions?',
          'The conditions after ' + (n === 1 ? 'it' : 'them') + ' will be renumbered.',
          function () { state.conditions = state.conditions.filter(function (c) { return sel.indexOf(c.id) === -1; }); grid.selected = []; });
      }
    }
    if (gridId === 'resp-conditions') {
      if (name === 'link') { keepResponseFields(); return openLookup(); }
      if (name === 'unlink') {
        var m = sel.length;
        return confirmDialog(m === 1 ? 'Remove this link?' : 'Remove ' + m + ' links?',
          (m === 1 ? 'The condition' : 'The conditions') + ' will no longer be linked to this response. Nothing is deleted.',
          function () { sel.forEach(function (id) { var k = condition(id); k.responses = k.responses.filter(function (r) { return r !== current.id; }); }); grid.selected = []; });
      }
    }
  }

  function openRow(gridId, id) {
    var hash = { responses: '/response-', conditions: '/condition-', 'resp-conditions': '/condition-' }[gridId];
    go(scenarioName + hash + id);
  }

  // ---------------------------------------------------------------- events

  var menu = byId('sort-menu');
  function closeSortMenu() { menu.hidden = true; }
  function openSortMenu(button) {
    var gridId = button.closest('[data-grid]').dataset.grid;
    var col = COLUMNS[gridId].filter(function (c) { return c.key === button.dataset.col; })[0];
    menu.innerHTML = '<button type="button" role="menuitem" data-sort="1">' + col.sort[0] + '</button>' +
      '<button type="button" role="menuitem" data-sort="-1">' + col.sort[1] + '</button>';
    menu.dataset.grid = gridId;
    menu.dataset.col = col.key;
    var r = button.getBoundingClientRect();
    menu.style.left = (r.left + window.scrollX) + 'px';
    menu.style.top = (r.bottom + window.scrollY + 4) + 'px';
    menu.hidden = false;
  }
  menu.addEventListener('click', function (ev) {
    var item = ev.target.closest('[data-sort]');
    if (!item) return;
    state.grids[menu.dataset.grid].sort = { key: menu.dataset.col, dir: +item.dataset.sort };
    closeSortMenu();
    redraw();
  });

  // Keep what's typed on the task when a grid redraws it.
  function keepTaskFields() {
    if (current.kind !== 'task') return;
    state.advisories = field('advisories').value;
    state.complete = field('complete').checked;
  }
  function keepConditionFields() {
    if (current.kind !== 'condition') return;
    ['title', 'wording', 'needsReturn'].forEach(function (f) { current.record[f] = field(f).value; });
    if (field('category')) current.record.ret = { category: field('category').value, priority: field('priority').value, target: field('target').value };
  }

  // Keep an unsaved change to the flag when the response's grid redraws.
  function keepResponseFields() {
    if (current.kind !== 'response' || !field('flag')) return;
    current.flag = field('flag').value;
  }

  view.addEventListener('click', function (ev) {
    var t = ev.target;
    if (t.closest('[data-back]')) return leave();
    if (t.closest('[data-save]')) { if (save()) leave(); return; }
    var c = t.closest('[data-cmd]');
    if (c) { keepTaskFields(); keepConditionFields(); keepResponseFields(); return runCommand(c.dataset.cmd, c.closest('[data-commands]').dataset.commands); }
    var head = t.closest('.hmenu');
    if (head) {
      ev.stopPropagation();
      return menu.hidden || menu.dataset.col !== head.dataset.col || menu.dataset.grid !== head.closest('[data-grid]').dataset.grid ? openSortMenu(head) : closeSortMenu();
    }
    var table = t.closest('[data-grid]');
    if (!table) return;
    var gridId = table.dataset.grid, grid = state.grids[gridId];
    var link = t.closest('[data-open]');
    if (link) return openRow(gridId, link.dataset.open);
    if (!SELECTABLE[gridId]) return;
    keepTaskFields(); keepConditionFields(); keepResponseFields();
    if (t.closest('[data-select-all]')) {
      var ids = Array.prototype.map.call(table.querySelectorAll('tbody tr'), function (r) { return r.dataset.id; });
      grid.selected = grid.selected.length === ids.length ? [] : ids;
      return redraw();
    }
    var box = t.closest('[data-select]');
    if (box) {
      var at = grid.selected.indexOf(box.dataset.select);
      if (at > -1) grid.selected.splice(at, 1); else grid.selected.push(box.dataset.select);
      return redraw();
    }
    // Clicking a row, away from its link or checkbox, selects just that row.
    var tr = t.closest('tbody tr');
    if (tr) {
      grid.selected = [tr.dataset.id];
      var focused = t.closest('td');
      var col = focused ? Array.prototype.indexOf.call(tr.children, focused) : -1;
      redraw();
      var again = view.querySelector('[data-grid="' + gridId + '"] tr[data-id="' + tr.dataset.id + '"]');
      if (again && col > 0) again.children[col].focus();
    }
  });
  // Double-clicking a row opens its own record.
  view.addEventListener('dblclick', function (ev) {
    if (ev.target.closest('button')) return;
    var tr = ev.target.closest('tbody tr');
    if (tr) openRow(tr.closest('[data-grid]').dataset.grid, tr.dataset.id);
  });
  document.addEventListener('click', function (ev) { if (!ev.target.closest('#sort-menu')) closeSortMenu(); });
  view.addEventListener('input', function (ev) {
    if (!ev.target.name) return;
    markUnsaved();
    keepTaskFields();
    if (!byId('error') || byId('error').hidden) return;
    ev.target.classList.toggle('invalid', !ev.target.value.trim());
  });
  view.addEventListener('change', function (ev) {
    if (!ev.target.name) return;
    markUnsaved();
    // Business rule: the return's fields show only when a return is needed.
    if (ev.target.name === 'needsReturn') { keepConditionFields(); redraw(); }
  });

  // Cut-off cells: a tooltip below, after 300ms, only when the text is clipped
  // (as TruncatedCell.tsx).
  var tip = byId('tip'), tipTimer;
  view.addEventListener('mouseover', function (ev) {
    var cell = ev.target.closest('[data-tip]');
    if (!cell) return;
    var inner = cell.querySelector('.cell-link') || cell;
    if (inner.scrollWidth <= inner.clientWidth && cell.scrollWidth <= cell.clientWidth) return;
    clearTimeout(tipTimer);
    tipTimer = setTimeout(function () {
      tip.textContent = cell.textContent;
      var r = cell.getBoundingClientRect();
      tip.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 368)) + 'px';
      tip.style.top = (r.bottom + window.scrollY + 4) + 'px';
      tip.hidden = false;
    }, 300);
  });
  view.addEventListener('mouseout', function (ev) {
    if (ev.target.closest('[data-tip]')) { clearTimeout(tipTimer); tip.hidden = true; }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeSortMenu(); closeOverlay(); } });

  bar.addEventListener('change', function () {
    var scenario = bar.querySelector('[name="scenario"]:checked').value;
    reset(scenario);
    if (location.hash === '#' + scenario) route(); else go(scenario);
  });
  // How many records deep we are, so the back arrow can return to the last one.
  var depth = 0;
  window.addEventListener('hashchange', function () { depth++; route(); });

  // The responses come from the Bude consultation data on CDP.
  fetch('/cdp/consultation-responses-bude.json').then(function (r) { return r.json(); }).then(function (json) {
    data.consultees = json.consultees.map(function (c) { return Object.assign({}, c, { received: c.day ? addDays(STARTED, c.day) : '' }); });
    route();
  });
})();
