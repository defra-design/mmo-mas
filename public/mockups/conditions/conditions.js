// DESIGN EXPLORATION — Draft conditions and advisories, for MLA/2026/10016
// (Bude). The first look at ML-1817 (Conditions, advisories and returns),
// drawn from what the ticket and the TB2 flow say so far. The task opens
// once Record decision says the case officer intends to grant.
//
// What it shows, all as native D365 records and subgrids:
// - Consultee responses: every response with its Condition or advisory flag.
//   Opening one shows the response and position read-only, with the flag
//   editable until the decision is issued, and the conditions linked to it.
// - Conditions: a Condition record per condition (number, title, wording,
//   whether it needs a return), with N:N subgrids linking it to the consultee
//   responses and public comments it addresses (OOB Add existing).
// - Returns: a flow creates a Return record for each condition that needs
//   one, named and described from the condition. The case officer sets its
//   category, priority and target date.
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

  function cond(id, title, wording, needsReturn, responses, comments, ret) {
    return { id: id, title: title, wording: wording, needsReturn: needsReturn, responses: responses, comments: comments, ret: ret || { category: '', priority: '', target: '' } };
  }
  var DRAFTED = [
    cond('c1', 'Pollution prevention plan', 'The licence holder must submit a pollution prevention plan to the MMO for approval at least 4 weeks before the licensed activities begin. The plan must cover the management of surface water, concrete and cement washout, refuelling, and where plant is kept on the beach. The licensed activities must be carried out in line with the approved plan.', 'Yes', ['bude-ea'], ['comment-3', 'comment-12'], { category: 'Approval - external consultation', priority: 'High', target: '2027-01-11' }),
    cond('c2', 'Timing of works', 'The licensed activities must be completed before 15 May 2027, the start of the bathing season.', 'No', ['bude-ea'], []),
    cond('c3', 'Working hours', 'The hydraulic breaker must only be used between 8am and 6pm, Monday to Friday. No licensed activities may take place at weekends.', 'No', [], ['comment-1', 'comment-4', 'comment-7', 'comment-11']),
    cond('c4', 'Access to the slipway', 'The licence holder must keep the Summerleaze slipway open to people on foot throughout the works, with a marshal present whenever plant is moving on or near the slipway.', 'No', ['bude-mmo'], ['comment-2']),
    cond('c5', 'Notice to mariners', 'The licence holder must make sure a local notice to mariners is issued at least 14 days before the licensed activities begin, and must tell the UK Hydrographic Office when the works start and finish.', 'Yes', ['bude-mca'], [], { category: 'Notification', priority: 'Very low', target: '2027-02-15' }),
    cond('c6', 'Completion report', 'Within 10 days of completing the licensed activities, the licence holder must confirm to the MMO in writing that no concrete, steel or other materials have been left on the beach.', 'Yes', ['bude-mmo'], ['comment-5'])
  ];
  var DRAFTED_ADVISORIES = 'Cornwall Inshore Fisheries and Conservation Authority advises that you keep the slipway clear when crab and lobster boats are launching or landing, and put up a notice to tell bait diggers about the works.\n\nThe Maritime and Coastguard Agency advises that you contact them if the height of the repaired outfall will differ from the height in your application.';

  var SCENARIOS = { 'to-do': { conditions: [], advisories: '' }, drafted: { conditions: DRAFTED, advisories: DRAFTED_ADVISORIES } };

  // Columns. Choice columns sort A to Z, dates by date.
  var AZ = ['A to Z', 'Z to A'], NUM = ['Smallest to largest', 'Largest to smallest'], DATE = ['Older to Newer', 'Newer to Older'];
  var COLUMNS = {
    responses: [
      { key: 'name', label: 'Consultee', width: 300, link: true, sort: AZ },
      { key: 'flag', label: 'Condition or advisory', width: 200, sort: AZ },
      { key: 'position', label: 'Your position', sort: AZ }
    ],
    conditions: [
      { key: 'number', label: 'Number', width: 100, sort: NUM },
      { key: 'name', label: 'Title', width: 300, link: true, sort: AZ },
      { key: 'needsReturn', label: 'Needs a return', width: 150, sort: AZ },
      { key: 'linked', label: 'Responses and comments', sort: NUM }
    ],
    returns: [
      { key: 'reference', label: 'Reference', width: 200, sort: AZ },
      { key: 'name', label: 'Name', width: 240, link: true, sort: AZ },
      { key: 'category', label: 'Category', width: 260, sort: AZ },
      { key: 'priority', label: 'Priority', width: 120, sort: AZ },
      { key: 'target', label: 'Target date', date: true, sort: DATE }
    ],
    'cond-responses': [
      { key: 'name', label: 'Consultee', width: 320, link: true, sort: AZ },
      { key: 'flag', label: 'Condition or advisory', sort: AZ }
    ],
    'cond-comments': [
      { key: 'name', label: 'Name', width: 240, sort: AZ },
      { key: 'received', label: 'Date received', width: 150, date: true, sort: DATE },
      { key: 'text', label: 'Comment', sort: AZ }
    ],
    'resp-conditions': [
      { key: 'number', label: 'Number', width: 100, sort: NUM },
      { key: 'name', label: 'Title', link: true, sort: AZ }
    ]
  };

  var byId = function (id) { return document.getElementById(id); };
  var bar = byId('scenarios'), view = byId('view'), overlay = byId('overlay');
  var data = { consultees: [], comments: [] };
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
  function comment(id) { return data.comments.filter(function (c) { return c.id === id; })[0]; }
  function condition(id) { return state.conditions.filter(function (c) { return c.id === id; })[0]; }
  // Conditions are numbered automatically, in the order they were added.
  function numberOf(c) { return state.conditions.indexOf(c) + 1; }
  function withReturns() { return state.conditions.filter(function (c) { return c.needsReturn === 'Yes'; }); }
  // Return references are the case reference and R1, R2 and so on.
  function referenceOf(c) { return CASE_REF + '/R' + (withReturns().indexOf(c) + 1); }
  function responded(c) { return c.status !== 'No response needed'; }

  var ROWS = {
    responses: function () {
      return data.consultees.map(function (c) {
        return { id: c.id, name: c.name, flag: responded(c) ? state.flags[c.id] || '---' : '---', position: POSITIONS[c.id] || '---' };
      });
    },
    conditions: function () {
      return state.conditions.map(function (c) {
        return { id: c.id, number: numberOf(c), name: c.title, needsReturn: c.needsReturn || '---', linked: c.responses.length + c.comments.length };
      });
    },
    returns: function () {
      return withReturns().map(function (c) {
        return { id: c.id, reference: referenceOf(c), name: c.title, category: c.ret.category || '---', priority: c.ret.priority || '---', target: c.ret.target };
      });
    },
    'cond-responses': function () {
      return current.record.responses.map(function (id) { var c = consultee(id); return { id: id, name: c.name, flag: state.flags[id] || '---' }; });
    },
    'cond-comments': function () {
      return current.record.comments.map(function (id) { var c = comment(id); return { id: id, name: c.name, received: c.received, text: c.text }; });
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
  var SELECTABLE = { conditions: true, returns: true, 'cond-responses': true, 'cond-comments': true };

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
    } else if (id === 'returns') {
      cmds = selected === 1 ? cmd('edit', EDIT, 'Edit') : '';
    } else if (create) {
      cmds = selected ? cmd('unlink', BIN, 'Remove') : cmd('link', PLUS, create);
    }
    return '<div class="subgrid-head"><h2>' + title + '</h2><div class="subgrid-commands" data-commands="' + id + '">' + cmds + '</div></div>';
  }
  function cmd(name, icon, label) { return '<button class="command live" type="button" data-cmd="' + name + '">' + icon + label + '</button>'; }

  // ---------------------------------------------------------------- views

  function commands(extraSave) {
    return '<div class="commands" role="toolbar" aria-label="Commands">' +
      '<button class="command live" type="button" data-back aria-label="Back">' + BACK + '</button>' +
      '<button class="command" type="button" aria-label="Open in new window, illustration only">' + POPOUT + '</button>' +
      '<span class="divider"></span>' +
      (extraSave ? '<button class="command live" type="button" data-save-only>' + SAVE + 'Save</button>' : '') +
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
  function lookup(href, text) { return '<div class="lookup"><a href="' + href + '">' + esc(text) + '</a></div>'; }

  // The task: consultee responses, conditions, returns, advisories.
  function taskView() {
    view.innerHTML = commands() + header('Draft conditions and advisories', 'Task') +
      '<section class="card">' + subgridHead('Consultee responses', 'responses') +
      '<p class="intro">Open a response to change whether it needs a condition or an advisory. You can change this until the decision is issued.</p>' +
      gridHtml('responses', 'Consultee responses', ROWS.responses(), 'name') + '</section>' +
      '<section class="card">' + subgridHead('Conditions', 'conditions', 'Add condition') +
      gridHtml('conditions', 'Conditions', ROWS.conditions(), 'number') + '</section>' +
      '<section class="card">' + subgridHead('Returns', 'returns') +
      '<p class="intro">A return is added here for each condition that needs one. Open it to set its category, priority and target date.</p>' +
      gridHtml('returns', 'Returns', ROWS.returns(), 'reference') + '</section>' +
      '<section class="card"><h2>Advisories</h2><div class="stack">' +
      row('Advisories', '', '<textarea class="text" name="advisories" rows="8" aria-label="Advisories">' + esc(state.advisories) + '</textarea><div class="field-hint">These go in the decision letter under other matters. They are not part of the licence.</div>') +
      '</div></section>' +
      '<section class="card"><h2>Complete task</h2>' +
      row('Select to mark the task as complete', '', '<input class="check" name="complete" type="checkbox"' + (state.complete ? ' checked' : '') + '>') + '</section>';
  }

  // A Condition record's main form. Its N:N subgrids can only be used once
  // the record has been saved, as in D365.
  function conditionView() {
    var c = current.record, isNew = !condition(c.id);
    var notYet = '<div class="not-yet">To enable this content, save the record.</div>';
    view.innerHTML = errorBar() + commands(true) +
      header(isNew ? 'New condition' : c.title, 'Condition') +
      '<section class="card"><h2>Condition</h2><div class="stack">' +
      row('Number', LOCK, value(isNew ? '---' : numberOf(condition(c.id)))) +
      row('Title', REQ, '<input class="line" name="title" aria-label="Title" value="' + esc(c.title) + '">') +
      row('Condition wording', REQ, '<textarea class="text" name="wording" rows="6" aria-label="Condition wording">' + esc(c.wording) + '</textarea>') +
      row('Does the licence holder need to send a return for this condition?', REQ, choice('needsReturn', 'Does the licence holder need to send a return for this condition?', ['Yes', 'No'], c.needsReturn)) +
      (!isNew && c.needsReturn === 'Yes' ? row('Return', LOCK, lookup('#' + scenarioName + '/return-' + c.id, referenceOf(condition(c.id)))) : '') +
      '</div></section>' +
      '<section class="card">' + subgridHead('Consultee responses this condition addresses', 'cond-responses', isNew ? '' : 'Add response') +
      (isNew ? notYet : gridHtml('cond-responses', 'Consultee responses this condition addresses', ROWS['cond-responses'](), 'name')) + '</section>' +
      '<section class="card">' + subgridHead('Public comments this condition addresses', 'cond-comments', isNew ? '' : 'Add comment') +
      (isNew ? notYet : gridHtml('cond-comments', 'Public comments this condition addresses', ROWS['cond-comments'](), 'received')) + '</section>';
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
        row('Will this response need a condition or an advisory?', REQ, choice('flag', 'Will this response need a condition or an advisory?', FLAGS, state.flags[c.id]) +
          '<div class="field-hint">You can change this until the decision is issued.</div>') +
        '</div></section>' : '') +
      '<section class="card">' + subgridHead('Conditions that address this response', 'resp-conditions') +
      gridHtml('resp-conditions', 'Conditions that address this response', ROWS['resp-conditions'](), 'number') + '</section>';
  }

  // A Return record's form. A flow creates it from the condition, so its name
  // and description are the condition's title and wording.
  function returnView() {
    var c = condition(current.id), r = current.record;
    view.innerHTML = errorBar() + commands() + header(referenceOf(c), 'Return') +
      '<section class="card"><h2>Return</h2><div class="stack">' +
      row('Reference', LOCK, value(referenceOf(c))) +
      row('Condition', LOCK, lookup('#' + scenarioName + '/condition-' + c.id, numberOf(c) + '. ' + c.title)) +
      row('Name', LOCK, value(c.title)) +
      row('Description', LOCK, value(c.wording, true)) +
      row('Category', REQ, choice('category', 'Category', CATEGORIES, r.category)) +
      row('Priority', REQ, choice('priority', 'Priority', PRIORITIES, r.priority)) +
      row('Target date', REQ, '<input class="date" type="date" name="target" aria-label="Target date" value="' + esc(r.target) + '">') +
      '</div></section>';
  }

  // ---------------------------------------------------------------- routing

  // #scenario, #scenario/condition-ID (or condition-new), #scenario/response-ID, #scenario/return-ID
  function parseHash() {
    var parts = location.hash.slice(1).split('/');
    var scenario = SCENARIOS[parts[0]] ? parts[0] : 'to-do';
    var m = /^(condition|response|return)-(.+)$/.exec(parts[1] || '');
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
      conditions: s.conditions.map(function (c) { return Object.assign({}, c, { responses: c.responses.slice(), comments: c.comments.slice(), ret: Object.assign({}, c.ret) }); }),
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
      current.record = c ? Object.assign({}, c) : { id: 'c' + (nextId++), title: '', wording: '', needsReturn: '', responses: [], comments: [], ret: { category: '', priority: '', target: '' } };
      current.dirty = !c;
      // Links are saved straight away (OOB associate), so they belong to the record.
      if (c) { current.record.responses = c.responses; current.record.comments = c.comments; }
      state.grids['cond-responses'] = null; state.grids['cond-comments'] = null;
      conditionView();
    } else if (h.kind === 'response' && consultee(h.id)) {
      state.grids['resp-conditions'] = null;
      responseView();
    } else if (h.kind === 'return' && condition(h.id) && condition(h.id).needsReturn === 'Yes') {
      current.record = Object.assign({}, condition(h.id).ret);
      returnView();
    } else {
      current.kind = 'task';
      taskView();
    }
    view.dataset.view = current.kind;
    window.scrollTo(0, 0);
  }
  function redraw() {
    var y = window.scrollY;
    ({ task: taskView, condition: conditionView, response: responseView, 'return': returnView })[current.kind]();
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
      if (!check([['title', 'Title'], ['wording', 'Condition wording'], ['needsReturn', 'Return needed']])) return false;
      var r = current.record, existing = condition(r.id);
      r.title = field('title').value.trim();
      r.wording = field('wording').value.trim();
      r.needsReturn = field('needsReturn').value;
      // A flow adds or removes the Return record when Needs a return changes.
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
    if (current.kind === 'return') {
      if (!check([['category', 'Category'], ['priority', 'Priority'], ['target', 'Target date']])) return false;
      condition(current.id).ret = { category: field('category').value, priority: field('priority').value, target: field('target').value };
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
  // of records to tick. Records already linked can't be picked again.
  function openLookup(kind) {
    var isResponse = kind === 'responses';
    var linked = current.record[kind];
    var records = isResponse
      ? data.consultees.filter(responded).map(function (c) { return { id: c.id, name: c.name, detail: (state.flags[c.id] || '---') + ' · ' + c.type }; })
      : data.comments.map(function (c) { return { id: c.id, name: c.name, detail: show(c.received) + ' · ' + c.text }; });
    overlay.innerHTML = '<div class="scrim" data-close></div><div class="pane" role="dialog" aria-modal="true" aria-labelledby="pane-title">' +
      '<div class="pane-head"><h2 id="pane-title">Lookup records</h2><button class="pane-close" type="button" aria-label="Close" data-close>✕</button></div>' +
      '<div class="pane-body"><div class="label-above">Look for ' + (isResponse ? 'Consultee responses' : 'Public comments') + '</div>' +
      '<input class="search" type="search" placeholder="Search" aria-label="Search" data-search>' +
      '<div data-results>' + records.map(function (r) {
        var done = linked.indexOf(r.id) > -1;
        return '<label class="result' + (done ? ' linked' : '') + '" data-name="' + esc((r.name + ' ' + r.detail).toLowerCase()) + '"><input type="checkbox" value="' + r.id + '"' + (done ? ' checked disabled' : '') + '><span>' + esc(r.name) + '<small>' + esc(r.detail.length > 110 ? r.detail.slice(0, 110) + '…' : r.detail) + '</small></span></label>';
      }).join('') + '</div></div>' +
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
      pane.querySelectorAll('input[type=checkbox]:checked:not(:disabled)').forEach(function (b) { linked.push(b.value); });
      closeOverlay();
      redraw();
    });
  }

  // OOB confirmation, with Delete relabelled Remove.
  function confirmDialog(title, text, onYes) {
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
          'The conditions after it will be renumbered. Any return for ' + (n === 1 ? 'this condition' : 'these conditions') + ' will be removed too.',
          function () { state.conditions = state.conditions.filter(function (c) { return sel.indexOf(c.id) === -1; }); grid.selected = []; });
      }
    }
    if (gridId === 'returns' && name === 'edit') return openRow(gridId, sel[0]);
    var kind = gridId === 'cond-responses' ? 'responses' : 'comments';
    if (name === 'link') return openLookup(kind);
    if (name === 'unlink') {
      return confirmDialog(sel.length === 1 ? 'Remove this link?' : 'Remove ' + sel.length + ' links?',
        'The condition will no longer be linked to ' + (sel.length === 1 ? 'this ' + (kind === 'responses' ? 'response' : 'comment') : 'these ' + kind) + '. Nothing else is deleted.',
        function () { current.record[kind] = current.record[kind].filter(function (id) { return sel.indexOf(id) === -1; }); if (condition(current.record.id)) condition(current.record.id)[kind] = current.record[kind]; grid.selected = []; });
    }
  }

  function openRow(gridId, id) {
    var hash = {
      responses: '/response-', conditions: '/condition-', returns: '/return-',
      'cond-responses': '/response-', 'resp-conditions': '/condition-'
    }[gridId];
    // Public comments have no link here: they open on Review consultation responses.
    if (gridId === 'cond-comments') return;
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
  }

  view.addEventListener('click', function (ev) {
    var t = ev.target;
    if (t.closest('[data-back]')) return leave();
    if (t.closest('[data-save]')) { if (save()) leave(); return; }
    if (t.closest('[data-save-only]')) {
      // Save keeps the form open. A new condition gets its number, and its
      // subgrids can now be used.
      if (save()) {
        history.replaceState(null, '', '#' + scenarioName + '/condition-' + current.record.id);
        route();
      }
      return;
    }
    var c = t.closest('[data-cmd]');
    if (c) { keepTaskFields(); keepConditionFields(); return runCommand(c.dataset.cmd, c.closest('[data-commands]').dataset.commands); }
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
    keepTaskFields(); keepConditionFields();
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
  view.addEventListener('change', function (ev) { if (ev.target.name) markUnsaved(); });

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

  // The responses and comments come from the Bude consultation data on CDP.
  fetch('/cdp/consultation-responses-bude.json').then(function (r) { return r.json(); }).then(function (json) {
    data.consultees = json.consultees.map(function (c) { return Object.assign({}, c, { received: c.day ? addDays(STARTED, c.day) : '' }); });
    data.comments = json.comments.map(function (c, i) { return Object.assign({}, c, { id: 'comment-' + (i + 1), received: addDays(STARTED, c.day) }); });
    route();
  });
})();
