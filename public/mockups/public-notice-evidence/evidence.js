// DESIGN EXPLORATION — Review public notice evidence, revisited, for
// MLA/2026/10013 (Brixham). The D365 developer suggested a second level of
// grid: the task lists the Location records, and each Location's form lists
// its Photograph set records, one row per set the applicant sent. The first
// set is a row; every resubmission adds another row to that location. The
// caseworker opens a set to view its photographs and say whether they accept
// them.
//
// Two scenarios on the bar: the first submission, and after the applicant
// has resubmitted twice. Views are picked by the hash (#scenario/location-1/set-2)
// so the browser's back button works. Nothing is kept: switching the bar or
// reloading starts again.
(function () {
  var NOT_ACCEPTED = 'No - request new photos';
  var EVIDENCE = '/cdp/evidence/brixham/';

  var LOCATIONS = [
    { name: 'Brixham Fish Quay, public noticeboard by the market entrance', date: '2026-11-09' },
    { name: 'Brixham harbour, noticeboard by the harbour office', date: '2026-11-09' },
    { name: 'Brixham breakwater, sign post by the breakwater steps', date: '2026-11-10' },
    { name: 'Brixham Marina, noticeboard by the walkway gate', date: '2026-11-10' }
  ];

  // Photographs for a set. Only locations 1 and 4 have replacement photographs
  // in the prototype, so a second resubmission reuses them.
  function photos(number, replacement) {
    var stem = EVIDENCE + 'location-' + number + (replacement ? '-replacement' : '');
    return { closeUp: stem + '-close-up.svg', surroundings: stem + '-surroundings.svg' };
  }
  function original(number, decision, comments) {
    return { submitted: '2026-11-11', photos: photos(number, false), decision: decision || '', comments: comments || '' };
  }
  function resubmission(number, submitted, decision, comments) {
    return { submitted: submitted, photos: photos(number, true), decision: decision || '', comments: comments || '' };
  }

  var SCENARIOS = {
    first: {
      intro: ['The applicant submitted evidence on 11 November 2026.'],
      sets: [[original(1)], [original(2)], [original(3)], [original(4)]]
    },
    resubmitted: {
      intro: [
        'The applicant submitted evidence on 11 November 2026.',
        'The applicant resubmitted evidence on 24 November 2026 and 3 December 2026.'
      ],
      sets: [
        [
          original(1, NOT_ACCEPTED, 'The close-up photograph does not clearly show the full notice and the surroundings photograph does not show where it was displayed. Provide clear replacement photographs showing the complete notice and its location.'),
          resubmission(1, '2026-11-24', NOT_ACCEPTED, 'The close-up photograph now shows the whole notice, but another poster covers the closing date. Provide a close-up photograph with the whole notice uncovered.'),
          resubmission(1, '2026-12-03')
        ],
        [original(2, 'Yes')],
        [original(3, 'Yes')],
        [
          original(4, NOT_ACCEPTED, 'The close-up photograph is blurred and the notice text cannot be read. Provide a clear replacement close-up photograph of the notice.'),
          resubmission(4, '2026-11-24')
        ]
      ]
    }
  };

  // Column sets for the two subgrids. Choice columns sort A to Z, dates by date.
  var LOCATION_COLUMNS = [
    { key: 'location', label: 'Location', width: 140, sort: ['A to Z', 'Z to A'] },
    { key: 'name', label: 'Location name', width: 260, link: true, sort: ['A to Z', 'Z to A'] },
    { key: 'date', label: 'Date displayed', width: 150, date: true, sort: ['Older to Newer', 'Newer to Older'] },
    { key: 'status', label: 'Status', width: 130, sort: ['A to Z', 'Z to A'] },
    { key: 'accepted', label: 'Photographs accepted', sort: ['A to Z', 'Z to A'] }
  ];
  var SET_COLUMNS = [
    { key: 'name', label: 'Photograph set', width: 220, link: true, sort: ['A to Z', 'Z to A'] },
    { key: 'submitted', label: 'Date submitted', width: 150, date: true, sort: ['Older to Newer', 'Newer to Older'] },
    { key: 'status', label: 'Status', width: 130, sort: ['A to Z', 'Z to A'] },
    { key: 'accepted', label: 'Photographs accepted', sort: ['A to Z', 'Z to A'] }
  ];

  var byId = function (id) { return document.getElementById(id); };
  var bar = byId('scenarios');
  var view = byId('view');
  var state, scenarioName;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function show(iso) { var p = iso.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }

  var LOCK = '<svg class="lock" viewBox="0 0 20 20" aria-label="Read-only" role="img"><path d="M6.5 8V6a3.5 3.5 0 0 1 7 0v2M5 8h10v9H5z" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>';
  var REQ = '<span class="req" aria-label="Required">*</span>';
  var CHEVRON = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>';
  var TICK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.6l4.6-5"/></svg>';
  var IMAGE = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="1.5"/><circle cx="10.5" cy="6" r="1.2"/><path d="m2.5 12 4-4 5 5"/></svg>';
  var BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5l-7 7 7 7M7 12h14"/></svg>';
  var POPOUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 4h7v7m0-7L10 14M10 5H4v15h15v-6"/></svg>';
  var SAVE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/></svg>';

  // ---------------------------------------------------------------- records

  // A set's name: the first is the original photographs, then each resubmission is numbered.
  function setName(index) { return index === 0 ? 'Original photographs' : 'Resubmission ' + index; }
  function latest(locationIndex) { var sets = state.sets[locationIndex]; return sets[sets.length - 1]; }
  function isLatest(locationIndex, setIndex) { return setIndex === state.sets[locationIndex].length - 1; }
  function decided(set) { return Boolean(set.decision) && (set.decision !== NOT_ACCEPTED || Boolean(set.comments.trim())); }

  // A set is Done once reviewed. A location follows its latest set, as the
  // Status column on the live task: To do, Resubmitted when the latest set is
  // a resubmission still to review, or Done.
  function setStatus(set) { return decided(set) ? 'Done' : 'To do'; }
  function locationStatus(index) {
    var set = latest(index);
    if (decided(set)) return 'Done';
    return state.sets[index].length > 1 ? 'Resubmitted' : 'To do';
  }

  function locationRows() {
    return LOCATIONS.map(function (l, i) {
      return { id: i, location: 'Location ' + (i + 1), name: l.name, date: l.date, status: locationStatus(i), accepted: latest(i).decision || '---' };
    });
  }
  function setRows(locationIndex) {
    return state.sets[locationIndex].map(function (s, i) {
      return { id: i, name: setName(i), submitted: s.submitted, status: setStatus(s), accepted: s.decision || '---' };
    });
  }

  // ---------------------------------------------------------------- subgrid

  // A D365 read-only subgrid drawn in HTML, following the grid conventions:
  // select column, row and cell hover, click a row to select it, the primary
  // column's link or a double-click opens the record, header sort menu, a
  // tooltip on cut-off cells, and a Rows / Selected footer. Neither grid has
  // commands: locations and photograph sets come from the applicant.
  function gridHtml(id, label, columns, rows, grid) {
    var key = grid.sort.key, dir = grid.sort.dir;
    var shown = rows.slice().sort(function (a, b) { return String(a[key]).localeCompare(String(b[key]), undefined, { numeric: true }) * dir; });
    var all = shown.length > 0 && shown.every(function (r) { return grid.selected.indexOf(r.id) > -1; });
    var headState = all ? 'true' : grid.selected.length ? 'mixed' : 'false';
    var minWidth = 44 + columns.reduce(function (sum, c) { return sum + (c.width || 200); }, 0);
    return '' +
      '<div class="subgrid-wrap"><table class="grid" data-grid="' + id + '" aria-label="' + label + '" style="min-width:' + minWidth + 'px">' +
      '<colgroup><col style="width:44px">' + columns.map(function (c) { return '<col' + (c.width ? ' style="width:' + c.width + 'px"' : '') + '>'; }).join('') + '</colgroup>' +
      '<thead><tr><th class="select"><button type="button" class="gcheck" role="checkbox" aria-checked="' + headState + '" aria-label="Select all" data-select-all>' + TICK + '</button></th>' +
      columns.map(function (c) {
        var arrow = key === c.key ? (dir === 1 ? ' ↑' : ' ↓') : '';
        return '<th class="col"><button type="button" class="hmenu" data-col="' + c.key + '" aria-haspopup="menu">' + c.label + arrow + CHEVRON + '</button></th>';
      }).join('') + '</tr></thead><tbody>' +
      shown.map(function (r) {
        var on = grid.selected.indexOf(r.id) > -1;
        return '<tr data-id="' + r.id + '"' + (on ? ' class="selected"' : '') + '>' +
          '<td class="select"><button type="button" class="gcheck" role="checkbox" aria-checked="' + on + '" aria-label="Select ' + esc(r.name) + '" data-select="' + r.id + '">' + TICK + '</button></td>' +
          columns.map(function (c) {
            var value = c.date ? show(r[c.key]) : esc(r[c.key]);
            return '<td class="cell" tabindex="0" data-tip>' + (c.link ? '<button type="button" class="cell-link" data-open="' + r.id + '">' + value + '</button>' : value) + '</td>';
          }).join('') + '</tr>';
      }).join('') +
      '</tbody></table></div>' +
      '<div class="grid-footer"><span>Rows: ' + shown.length + '</span>' + (grid.selected.length ? '<span>Selected: ' + grid.selected.length + '</span>' : '') + '</div>';
  }

  // Each grid's sort and selection, kept while the caseworker moves between
  // records, as D365 remembers a grid's view.
  function gridState(id, sortKey) {
    if (!state.grids[id]) state.grids[id] = { sort: { key: sortKey, dir: 1 }, selected: [] };
    return state.grids[id];
  }

  // ---------------------------------------------------------------- views

  function commands(saveLabel) {
    return '<div class="commands" role="toolbar" aria-label="Commands">' +
      '<button class="command live" type="button" data-back aria-label="Back">' + BACK + '</button>' +
      '<button class="command" type="button" aria-label="Open in new window, illustration only">' + POPOUT + '</button>' +
      '<span class="divider"></span>' +
      '<button class="command live" type="button" data-save>' + SAVE + saveLabel + '</button></div>';
  }
  function header(title, entity, saved) {
    return '<section class="card record"><h1>' + esc(title) + ' <span data-save-state>- ' + (saved ? 'Saved' : 'Unsaved') + '</span></h1><div>' + entity + '</div></section>';
  }
  function row(label, deco, field) {
    return '<div class="row"><div class="label">' + label + '</div><div class="deco">' + deco + '</div><div class="fields">' + field + '</div></div>';
  }
  function value(text, multiline) { return '<div class="value' + (multiline ? ' multiline' : '') + '" style="white-space:pre-wrap">' + esc(text) + '</div>'; }
  function imageLink(href, text) { return '<div class="image-link"><a href="' + href + '" target="_blank" rel="noopener noreferrer">' + IMAGE + text + ' (opens in new tab)</a></div>'; }

  // The task: the Location records in a subgrid, as on the live task.
  function taskView() {
    var grid = gridState('locations', 'location');
    view.innerHTML = commands('Save and close') +
      header('Review public notice evidence', 'Task', true) +
      '<section class="card"><h2>Site notice evidence</h2>' +
      '<div class="intro">' + SCENARIOS[scenarioName].intro.map(function (p) { return '<p>' + p + '</p>'; }).join('') + '</div>' +
      gridHtml('locations', 'Site notice locations', LOCATION_COLUMNS, locationRows(), grid) + '</section>';
    view.dataset.view = 'task';
  }

  // A Location record's form: the location, then a subgrid of its photograph
  // sets. Nothing on the location itself is edited.
  function locationView(index) {
    var l = LOCATIONS[index];
    var grid = gridState('sets-' + index, 'submitted');
    view.innerHTML = commands('Save and close') +
      header(l.name, 'Location', true) +
      '<section class="card"><div class="subheading">Location ' + (index + 1) + '</div><div class="stack">' +
      row('Location name', LOCK, value(l.name)) +
      row('Date displayed', LOCK, value(show(l.date))) +
      '</div></section>' +
      '<section class="card"><h2>Photographs</h2>' +
      '<p class="intro">Each set of photographs the applicant sends for this location is a row. Open a set to view the photographs and say whether you accept them.</p>' +
      gridHtml('sets-' + index, 'Photograph sets for Location ' + (index + 1), SET_COLUMNS, setRows(index), grid) + '</section>';
    view.dataset.view = 'location';
  }

  // A Photograph set record's form: the photographs, then the review. A set
  // that has been replaced by a resubmission is read-only, with the generic
  // read-only notification (placeholder wording) and Save and close kept, as
  // on the other read-only tasks in the prototype.
  function setView(locationIndex, setIndex) {
    var set = state.sets[locationIndex][setIndex];
    var locked = !isLatest(locationIndex, setIndex);
    var number = locationIndex + 1;
    var options = ['Yes', NOT_ACCEPTED].map(function (o) { return '<option' + (set.decision === o ? ' selected' : '') + '>' + o + '</option>'; }).join('');
    var decision = locked
      ? row('Do you accept these photographs?', LOCK, value(set.decision || '---'))
      : row('Do you accept these photographs?', REQ, '<select class="choice" name="decision" aria-label="Do you accept these photographs?"><option value="">---</option>' + options + '</select>');
    var comments = locked
      ? row('What is wrong with the photographs?', LOCK, value(set.comments, true))
      : row('What is wrong with the photographs?', REQ, '<textarea class="text" name="comments" aria-label="What is wrong with the photographs?">' + esc(set.comments) + '</textarea>');
    view.innerHTML =
      '<div class="notification" id="error" role="alert" hidden><span class="notification-icon" aria-hidden="true">✕</span><span id="error-text"></span></div>' +
      (locked ? '<div class="notification read-only" role="note"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6.5 8V6a3.5 3.5 0 0 1 7 0v2M5 8h10v9H5z" fill="none" stroke="#323130" stroke-width="1.2"/></svg><span>This record is read-only.</span></div>' : '') +
      commands('Save and close') +
      header(setName(setIndex), 'Photograph set', true) +
      '<section class="card"><div class="subheading">Photographs</div><div class="stack">' +
      row('Location', LOCK, '<div class="lookup"><a href="#' + scenarioName + '/location-' + number + '">' + esc(LOCATIONS[locationIndex].name) + '</a></div>') +
      row('Date submitted', LOCK, value(show(set.submitted))) +
      row('Close-up photograph of the notice', '', imageLink(set.photos.closeUp, 'View close-up photograph of the notice')) +
      row('Photograph showing the notice in its surroundings', '', imageLink(set.photos.surroundings, 'View photograph of the notice in its surroundings')) +
      '</div></section>' +
      '<section class="card"><h2>Your review</h2><div class="stack">' + decision +
      '<div data-comments' + (set.decision === NOT_ACCEPTED ? '' : ' hidden') + ' class="stack">' + comments +
      (locked ? '' : '<p class="hint-plain">Say which photograph is affected - the close-up, the one showing the notice in its surroundings or both. Tell the applicant what they need to provide instead. This will be sent to the applicant, so keep it factual and clear.</p>') +
      '</div></div></section>';
    view.dataset.view = 'set';
    view.dataset.locked = locked ? 'true' : '';
  }

  // ---------------------------------------------------------------- routing

  // #scenario, #scenario/location-N or #scenario/location-N/set-M (1-based).
  function parseHash() {
    var parts = location.hash.slice(1).split('/');
    var scenario = SCENARIOS[parts[0]] ? parts[0] : 'first';
    var loc = /^location-(\d+)$/.exec(parts[1] || '');
    var set = /^set-(\d+)$/.exec(parts[2] || '');
    return { scenario: scenario, location: loc ? +loc[1] - 1 : null, set: set ? +set[1] - 1 : null };
  }
  function go(hash) { location.hash = hash; }
  function hashFor(locationIndex, setIndex) {
    return scenarioName + (locationIndex === null ? '' : '/location-' + (locationIndex + 1) + (setIndex === null ? '' : '/set-' + (setIndex + 1)));
  }

  function reset(scenario) {
    scenarioName = scenario;
    var s = SCENARIOS[scenario];
    state = {
      grids: {},
      sets: s.sets.map(function (sets) { return sets.map(function (set) { return Object.assign({}, set); }); })
    };
    bar.querySelector('input[value="' + scenario + '"]').checked = true;
  }

  var current = { location: null, set: null };
  function route() {
    var h = parseHash();
    if (h.scenario !== scenarioName) reset(h.scenario);
    var loc = h.location !== null && LOCATIONS[h.location] ? h.location : null;
    var set = loc !== null && h.set !== null && state.sets[loc][h.set] ? h.set : null;
    current = { location: loc, set: set };
    closeSortMenu();
    clearTimeout(tipTimer);
    tip.hidden = true;
    if (set !== null) setView(loc, set);
    else if (loc !== null) locationView(loc);
    else taskView();
    window.scrollTo(0, 0);
  }

  // ---------------------------------------------------------------- set form

  function field(name) { return view.querySelector('[name="' + name + '"]'); }
  function markUnsaved() { var s = view.querySelector('[data-save-state]'); if (s) s.textContent = '- Unsaved'; }

  // D365's inline message under a required field left empty: shown on a failed
  // save, gone as soon as the field has a value. Pass no message to clear it.
  function fieldError(el, message) {
    var box = el.closest('.fields'), old = box.querySelector('.field-error');
    if (old) old.remove();
    if (!message) return;
    var m = document.createElement('div');
    m.className = 'field-error';
    m.textContent = message;
    box.appendChild(m);
  }
  // OOB required-field check, as the live location form.
  function check() {
    var missing = [];
    var d = field('decision'), c = field('comments');
    var number = current.location + 1;
    if (!d.value) missing.push('Location ' + number + ' photograph acceptance');
    fieldError(d, d.value ? '' : 'Location ' + number + ' photograph acceptance' + ': Required fields must be filled in.');
    var needsComments = d.value === NOT_ACCEPTED && !c.value.trim();
    if (needsComments) missing.push('Location ' + number + ' photograph comments');
    fieldError(c, needsComments ? 'Location ' + number + ' photograph comments' + ': Required fields must be filled in.' : '');
    byId('error').hidden = missing.length === 0;
    byId('error-text').textContent = missing.length ? missing.join(', ') + ' : Required fields must be filled in.' : '';
    return missing.length === 0;
  }

  function save() {
    if (view.dataset.view === 'task') { location.href = '../index.html'; return; }
    if (view.dataset.view === 'location') return go(hashFor(null, null));
    if (!view.dataset.locked) {
      if (!check()) return;
      var set = state.sets[current.location][current.set];
      set.decision = field('decision').value;
      set.comments = set.decision === NOT_ACCEPTED ? field('comments').value.trim() : '';
    }
    go(hashFor(current.location, null));
  }
  // The back arrow leaves without saving.
  function back() {
    if (view.dataset.view === 'task') { location.href = '../index.html'; return; }
    if (view.dataset.view === 'location') return go(hashFor(null, null));
    go(hashFor(current.location, null));
  }

  // ---------------------------------------------------------------- events

  var menu = byId('sort-menu');
  function closeSortMenu() { menu.hidden = true; }
  function columnsFor(gridId) { return gridId === 'locations' ? LOCATION_COLUMNS : SET_COLUMNS; }
  function openSortMenu(button) {
    var gridId = button.closest('[data-grid]').dataset.grid;
    var col = columnsFor(gridId).filter(function (c) { return c.key === button.dataset.col; })[0];
    menu.innerHTML = '<button type="button" role="menuitem" data-sort="1">' + col.sort[0] + '</button>' +
      '<button type="button" role="menuitem" data-sort="-1">' + col.sort[1] + '</button>';
    menu.dataset.grid = gridId;
    menu.dataset.col = col.key;
    var r = button.getBoundingClientRect();
    menu.style.left = (r.left + window.scrollX) + 'px';
    menu.style.top = (r.bottom + window.scrollY + 4) + 'px';
    menu.hidden = false;
  }
  function redraw() { if (view.dataset.view === 'task') taskView(); else locationView(current.location); }
  function openRow(gridId, id) {
    if (gridId === 'locations') go(hashFor(id, null));
    else go(hashFor(current.location, id));
  }

  menu.addEventListener('click', function (ev) {
    var item = ev.target.closest('[data-sort]');
    if (!item) return;
    state.grids[menu.dataset.grid].sort = { key: menu.dataset.col, dir: +item.dataset.sort };
    closeSortMenu();
    redraw();
  });

  view.addEventListener('click', function (ev) {
    var t = ev.target;
    if (t.closest('[data-back]')) return back();
    if (t.closest('[data-save]')) return save();
    var head = t.closest('.hmenu');
    if (head) {
      ev.stopPropagation();
      return menu.hidden || menu.dataset.col !== head.dataset.col || menu.dataset.grid !== head.closest('[data-grid]').dataset.grid ? openSortMenu(head) : closeSortMenu();
    }
    var table = t.closest('[data-grid]');
    if (!table) return;
    var grid = state.grids[table.dataset.grid];
    var link = t.closest('[data-open]');
    if (link) return openRow(table.dataset.grid, +link.dataset.open);
    if (t.closest('[data-select-all]')) {
      var ids = Array.prototype.map.call(table.querySelectorAll('tbody tr'), function (r) { return +r.dataset.id; });
      grid.selected = grid.selected.length === ids.length ? [] : ids;
      return redraw();
    }
    var box = t.closest('[data-select]');
    if (box) {
      var id = +box.dataset.select, at = grid.selected.indexOf(id);
      if (at > -1) grid.selected.splice(at, 1); else grid.selected.push(id);
      return redraw();
    }
    // Clicking a row, away from its link or checkbox, selects just that row.
    var tr = t.closest('tbody tr');
    if (tr) {
      grid.selected = [+tr.dataset.id];
      var focused = t.closest('td');
      var col = focused ? Array.prototype.indexOf.call(tr.children, focused) : -1;
      redraw();
      // Keep the clicked cell's focus border after the redraw.
      var again = view.querySelector('[data-grid="' + table.dataset.grid + '"] tr[data-id="' + tr.dataset.id + '"]');
      if (again && col > 0) again.children[col].focus();
    }
  });
  // Double-clicking a row opens its own record.
  view.addEventListener('dblclick', function (ev) {
    if (ev.target.closest('button')) return;
    var tr = ev.target.closest('tbody tr');
    if (tr) openRow(tr.closest('[data-grid]').dataset.grid, +tr.dataset.id);
  });
  document.addEventListener('click', function (ev) { if (!ev.target.closest('#sort-menu')) closeSortMenu(); });

  view.addEventListener('input', function (ev) {
    if (!ev.target.name) return;
    markUnsaved();
    if (ev.target.name === 'decision') view.querySelector('[data-comments]').hidden = ev.target.value !== NOT_ACCEPTED;
    if (!byId('error').hidden) check();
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
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSortMenu(); });

  bar.addEventListener('change', function () {
    var scenario = bar.querySelector('[name="scenario"]:checked').value;
    reset(scenario);
    if (location.hash === '#' + scenario) route(); else go(scenario);
  });
  window.addEventListener('hashchange', route);
  route();
})();
