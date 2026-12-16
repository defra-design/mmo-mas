// DESIGN EXPLORATION — Draft conditions and advisories, for MLA/2026/10016
// (Bude). The first look at ML-1817 (Conditions, advisories and returns),
// drawn from what the ticket and the TB2 flow say so far. The task opens
// once Record decision says the case officer intends to grant.
//
// One page per condition. Conditions are linked to the responses and
// comments they address from the condition, as one condition often covers
// several comments: tick them all at once in the Lookup records pane.
// What it shows, all as native D365 records and fields:
// - Consultee responses: every response with its status, its Condition or
//   advisory flag and how many conditions are linked to it. Opening one shows
//   the response and position read-only, the flag editable until the
//   decision is issued, and a read-only list of the conditions linked to it.
// - Public comments: the same, but the subgrid's default view shows only the
//   comments flagged for a condition or an advisory, as a case can have
//   hundreds. The OOB view selector switches to all public comments.
// - Conditions: a Condition record per condition: number, title, wording and
//   whether it needs a return. If it does, a business rule shows the return's
//   category, priority and target date on the same form. The return itself
//   is made when the decision is issued. N:N subgrids link the condition to
//   the responses and comments it addresses (OOB Add existing). As in D365,
//   they can only be used once the condition has been saved.
// - Advisories: one multiple lines of text field, for the decision letter.
//
// Four versions, to compare (picked by ?link=):
// - From each response, including returns and sub-returns (default): as the
//   next one, but a return is its own record. A condition has a Returns
//   subgrid (more than one return each), and a return has a Sub-returns
//   subgrid for when it is due more than once (R3.1, R3.2), as in the legacy
//   system. A return has its own name and description, written by the
//   caseworker; a sub-return has its own description, priority and target
//   date. When the caseworker can't give a date, they write a deadline
//   description instead: one or the other is needed, through a business rule
//   that makes both required while both are empty. The condition and return
//   lookups show just the record's name, as D365 does. The reference is given
//   when the record is saved.
// - From each response, public comments removed (?link=response): Greg's content.
//   Public comments are not used to make conditions, so the task and the
//   conditions only deal with consultee responses. Each response links the
//   conditions that address it. This is the favoured way: there are only a
//   few responses to read, and each condition's title says what it is.
// - From each response and comment (?link=record): the condition form has no
//   links, and each response and comment links the conditions that address it.
// - From the condition (?link=condition): N:N subgrids on the condition form,
//   and a read-only list of conditions on each response and comment.
//
// Eight scenarios on the bar: each version, at the start of the task or
// with conditions written but nothing linked. Views are picked by the hash
// (#written/condition-c1) so the browser's back button works. Nothing is
// kept: switching the bar or reloading starts again.
(function () {
  var CASE_REF = 'MLA/2026/10016';
  var LINK = new URLSearchParams(location.search).get('link');
  if (LINK !== 'response' && LINK !== 'record' && LINK !== 'condition') LINK = 'returns';
  var RETURNS = LINK === 'returns';
  var FROM_RECORD = LINK !== 'condition';
  var NO_COMMENTS = RETURNS || LINK === 'response';
  var STARTED = '2026-11-02';
  var FLAGS = ['Condition', 'Advisory', 'Condition and advisory', 'None'];
  var CATEGORIES = ['Notification', 'Information', 'Disposal approval - MMO', 'Approval - external consultation'];
  var PRIORITIES = ['Very low', 'Low', 'Medium', 'High', 'Very high'];

  // The positions recorded on Review consultation responses, as on the Bude case.
  var POSITIONS = {
    'bude-ea': 'We agree with the objection. We will ask the applicant for a pollution prevention plan covering surface water, concrete and cement washout, refuelling and plant on the beach. If it is acceptable we will make it a condition, with the works finished before the bathing season starts on 15 May 2027.',
    'bude-mmo': 'We agree. We will add conditions to keep the slipway clear, with a marshal when plant is moving, and to check that no concrete or steel is left on the beach when the works are finished.',
    'bude-mca': 'We agree with telling the UK Hydrographic Office and issuing a local notice to mariners, and will add these. We do not think a lit marker is needed at this height and have contacted the Maritime and Coastguard Agency to discuss it.',
    'bude-ifca': 'No objection. We will add an advisory to keep the slipway clear when the crab and lobster boats are launching or landing, and to put up a notice for bait diggers.',
    'bude-he': 'No objection and no further comments. Nothing in the response needs a condition or an advisory.',
    'bude-cornwall': 'No objection. Planning permission for the site compound is for Cornwall Council to decide, not something the marine licence covers. The applicant will need to contact their planning team before work starts.'
  };
  var START_FLAGS = { 'bude-ea': 'Condition', 'bude-mmo': 'Condition', 'bude-mca': 'Condition and advisory', 'bude-ifca': 'Advisory', 'bude-he': 'None', 'bude-cornwall': 'None' };
  // Only on the version with public comments removed: a response that needs
  // neither a condition nor an advisory, to show how one looks in the grid.
  var EXTRA_CONSULTEE = {
    id: 'bude-he', name: 'Historic England', type: 'Request for advice',
    asked: 'We would like your advice on any effect on the historic environment, including heritage assets on or near Summerleaze beach.',
    day: 9, by: 'Helen Treloar',
    response: [
      'Thank you for consulting Historic England. We have no objection to the application.',
      'The works repair an existing outfall pipe along its current line, and the ground has already been disturbed when the pipe was laid. We do not think the works will harm any heritage asset or its setting.',
      'We have no further comments.'
    ]
  };
  var COMMENT_POSITIONS = {
    'comment-1': 'We agree 7am is too early near homes. We will limit use of the breaker to 8am to 6pm on weekdays and ask the applicant to tell nearby residents before work starts.',
    'comment-2': 'We will ask the applicant to confirm the slipway stays open for people on foot, with a marshal when plant is moving.',
    'comment-3': "Covered by the Environment Agency's advice. We will add a condition to keep plant on the sand and off the rocks, and the pollution prevention plan will cover concrete washout.",
    'comment-4': 'We will limit use of the breaker to 8am to 6pm on weekdays, with no weekend working, and ask the applicant to tell nearby residents before work starts.',
    'comment-5': 'Support noted.',
    'comment-6': 'We will ask the applicant to confirm where the site compound will go and to keep the level spaces near the slipway free.',
    'comment-7': 'We agree 7am is too early. We will limit use of the breaker to 8am to 6pm on weekdays.',
    'comment-8': 'We will ask the applicant to avoid using the breaker around high tide while the birds are roosting, and to keep people and plant off the breakwater.',
    'comment-9': 'Sewage overflows are not part of this application. We will point the commenter to South West Water and the Environment Agency.',
    'comment-10': 'We will ask the applicant to keep a route along the beach open around the fenced area while work is under way.',
    'comment-11': 'We will ask the applicant to tell nearby residents which days the breaker will be used, at least a week ahead.',
    'comment-12': "Covered by the Environment Agency's advice. We will ask the applicant why precast sections are not being used, and the pollution prevention plan will cover wet concrete.",
    'comment-13': 'We will ask the applicant whether the repair changes what is discharged after heavy rain, and whether the Sea Pool needs to close.'
  };
  var START_COMMENT_FLAGS = {
    'comment-1': 'Condition', 'comment-2': 'Condition', 'comment-3': 'Condition', 'comment-4': 'Condition', 'comment-5': 'None',
    'comment-6': 'None', 'comment-7': 'Condition', 'comment-8': 'Advisory', 'comment-9': 'None', 'comment-10': 'Advisory',
    'comment-11': 'Advisory', 'comment-12': 'Condition', 'comment-13': 'None'
  };
  // The Public comments subgrid's views. The first is the default.
  var COMMENT_VIEWS = { flagged: 'Comments needing a condition or advisory', all: 'All public comments' };

  function cond(id, title, wording, responses, comments, needsReturn, ret) {
    return { id: id, title: title, wording: wording, responses: responses, comments: comments, needsReturn: needsReturn, ret: ret || { category: '', priority: '', target: '' } };
  }
  // Conditions written, but not yet linked to any response or comment.
  var WRITTEN = [
    cond('c1', 'Pollution prevention plan', 'The licence holder must submit a pollution prevention plan to the MMO for approval at least 4 weeks before the licensed activities begin. The plan must cover the management of surface water, concrete and cement washout, refuelling, and where plant is kept on the beach. The licensed activities must be carried out in line with the approved plan.', [], [], 'Yes', { category: 'Approval - external consultation', priority: 'High', target: '2027-01-11' }),
    cond('c2', 'Timing of works', 'The licensed activities must be completed before 15 May 2027, the start of the bathing season.', [], [], 'No'),
    cond('c3', 'Working hours', 'The hydraulic breaker must only be used between 8am and 6pm, Monday to Friday. No licensed activities may take place at weekends.', [], [], 'No'),
    cond('c4', 'Access to the slipway', 'The licence holder must keep the Summerleaze slipway open to people on foot throughout the works, with a marshal present whenever plant is moving on or near the slipway.', [], [], 'No'),
    cond('c5', 'Notice to mariners', 'The licence holder must make sure a local notice to mariners is issued at least 14 days before the licensed activities begin, and must tell the UK Hydrographic Office when the works start and finish.', [], [], 'Yes', { category: 'Notification', priority: 'Very low', target: '2027-02-15' }),
    cond('c6', 'Completion report', 'Within 10 days of completing the licensed activities, the licence holder must confirm to the MMO in writing that no concrete, steel or other materials have been left on the beach.', [], [], 'Yes', { category: 'Information', priority: 'Low', target: '2027-05-25' })
  ];
  // Returns version: the returns on the written conditions. Notice to mariners
  // has two returns, and telling the UK Hydrographic Office is due twice, so
  // it has two sub-returns.
  var WRITTEN_RETURNS = [
    { id: 'r1', condition: 'c1', name: 'Pollution prevention plan', description: 'Submit a pollution prevention plan to the MMO for approval at least 4 weeks before the licensed activities begin.', category: 'Approval - external consultation', priority: 'High', target: '2027-01-11' },
    { id: 'r2', condition: 'c5', name: 'Local notice to mariners', description: 'Make sure a local notice to mariners is issued at least 14 days before the licensed activities begin.', category: 'Notification', priority: 'Very low', target: '2027-02-15' },
    { id: 'r3', condition: 'c5', name: 'Tell the UK Hydrographic Office', description: 'Tell the UK Hydrographic Office when the works start and when they finish.', category: 'Notification', priority: 'Very low', target: '2027-03-01' },
    { id: 'r4', condition: 'c6', name: 'Completion report', description: 'Within 10 days of completing the licensed activities, confirm to the MMO in writing that no concrete, steel or other materials have been left on the beach.', category: 'Information', priority: 'Low', target: '', deadline: 'Within 10 days of the works finishing' }
  ];
  var WRITTEN_SUBRETURNS = [
    { id: 's1', ret: 'r3', description: 'Tell the UK Hydrographic Office that the works have started.', priority: 'Very low', target: '2027-03-01' },
    { id: 's2', ret: 'r3', description: 'Tell the UK Hydrographic Office that the works have finished.', priority: 'Very low', target: '', deadline: 'Within 1 week of the works finishing' }
  ];
  var WRITTEN_ADVISORIES = 'Cornwall Inshore Fisheries and Conservation Authority advises that you keep the slipway clear when crab and lobster boats are launching or landing, and put up a notice to tell bait diggers about the works.\n\nThe Maritime and Coastguard Agency advises that you contact them if the height of the repaired outfall will differ from the height in your application.';

  var SCENARIOS = {
    'to-do': { conditions: [], returns: [], subreturns: [], advisories: '' },
    written: { conditions: WRITTEN, returns: WRITTEN_RETURNS, subreturns: WRITTEN_SUBRETURNS, advisories: WRITTEN_ADVISORIES }
  };

  // Columns. Choice columns sort A to Z, dates by date.
  var AZ = ['A to Z', 'Z to A'], NUM = ['Smallest to largest', 'Largest to smallest'], DATE = ['Older to Newer', 'Newer to Older'];
  var COLUMNS = {
    responses: [
      { key: 'name', label: 'Consultee', width: 280, link: true, sort: AZ },
    ].concat(NO_COMMENTS ? [] : [{ key: 'status', label: 'Response status', width: 180, sort: AZ }]).concat([
      { key: 'flag', label: 'Condition or advisory', width: 200, sort: AZ },
      // Rollup columns in D365: they count the links on a schedule, not straight away.
      { key: 'count', label: 'Linked conditions', width: 150, sort: NUM },
      { key: 'position', label: 'Your position', sort: AZ }
    ]),
    comments: [
      { key: 'name', label: 'Name', width: 200, link: true, sort: AZ },
      { key: 'received', label: 'Date received', width: 150, date: true, sort: DATE },
      { key: 'flag', label: 'Condition or advisory', width: 200, sort: AZ },
      { key: 'count', label: 'Linked conditions', width: 150, sort: NUM },
      { key: 'position', label: 'Your position', sort: AZ }
    ],
    conditions: [
      { key: 'number', label: 'Number', width: 100, sort: NUM },
      { key: 'name', label: 'Title', width: 280, link: true, sort: AZ },
      { key: 'responses', label: 'Linked responses', width: NO_COMMENTS && !RETURNS ? null : 160, sort: NUM }
    ].concat(NO_COMMENTS ? [] : [{ key: 'comments', label: 'Linked comments', sort: NUM }])
     .concat(RETURNS ? [{ key: 'returns', label: 'Returns', sort: NUM }] : []),
    // The same Condition table, through a second view filtered to the ones
    // that need a return. Priority sorts in the choice's own order, as D365 does.
    // Returns version: the Return table, every return on the case.
    returns: RETURNS ? [
      { key: 'reference', label: 'Reference', width: 190, link: true, sort: NUM },
      { key: 'name', label: 'Name', width: 240, sort: AZ },
      { key: 'condition', label: 'Condition', width: 220, sort: AZ },
      { key: 'category', label: 'Category', width: 250, sort: AZ },
      { key: 'priority', label: 'Priority', width: 120, sort: ['Very low to very high', 'Very high to very low'], sortBy: 'priorityRank' },
      { key: 'target', label: 'Target date', width: 130, date: true, sort: DATE },
      { key: 'deadline', label: 'Deadline description', width: 260, sort: AZ },
      { key: 'subs', label: 'Sub-returns', sort: NUM }
    ] : [
      { key: 'reference', label: 'Reference', width: 190, link: true, sort: NUM },
      { key: 'name', label: 'Name', width: 260, sort: AZ },
      { key: 'category', label: 'Category', width: 260, sort: AZ },
      { key: 'priority', label: 'Priority', width: 130, sort: ['Very low to very high', 'Very high to very low'], sortBy: 'priorityRank' },
      { key: 'target', label: 'Target date', date: true, sort: DATE }
    ],
    // On a condition: its returns. On a return: its sub-returns.
    'cond-returns': [
      { key: 'reference', label: 'Reference', width: 190, link: true, sort: NUM },
      { key: 'name', label: 'Name', width: 240, sort: AZ },
      { key: 'category', label: 'Category', width: 250, sort: AZ },
      { key: 'priority', label: 'Priority', width: 120, sort: ['Very low to very high', 'Very high to very low'], sortBy: 'priorityRank' },
      { key: 'target', label: 'Target date', width: 130, date: true, sort: DATE },
      { key: 'deadline', label: 'Deadline description', width: 260, sort: AZ },
      { key: 'subs', label: 'Sub-returns', sort: NUM }
    ],
    'return-subs': [
      { key: 'reference', label: 'Reference', width: 220, link: true, sort: NUM },
      { key: 'description', label: 'Description', width: 360, sort: AZ },
      { key: 'priority', label: 'Priority', width: 160, sort: ['Very low to very high', 'Very high to very low'], sortBy: 'priorityRank' },
      { key: 'target', label: 'Target date', width: 130, date: true, sort: DATE },
      { key: 'deadline', label: 'Deadline description', sort: AZ }
    ],
    'cond-responses': [
      { key: 'name', label: 'Consultee', width: 320, link: true, sort: AZ },
      { key: 'flag', label: 'Condition or advisory', sort: AZ }
    ],
    'cond-comments': [
      { key: 'name', label: 'Name', width: 200, link: true, sort: AZ },
      { key: 'received', label: 'Date received', width: 150, date: true, sort: DATE },
      { key: 'flag', label: 'Condition or advisory', width: 200, sort: AZ },
      { key: 'text', label: 'Comment', sort: AZ }
    ],
    'linked-conditions': [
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
  var CROSS = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6"/></svg>';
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
  // Responded if the data has a response. The consultation has closed, so a
  // consultee asked for advice who hasn't responded (Natural England) never will.
  function responded(c) { return Boolean(c.response); }
  function statusOf(c) { return responded(c) ? 'Responded' : c.status || 'Did not respond'; }
  function flagged(flag) { return !!flag && flag !== 'None'; }
  // How many conditions are linked to a response or comment.
  // Returns version. Returns are numbered R1, R2… in condition order, then
  // in the order they were added; sub-returns R3.1, R3.2… within their return.
  function returnRecord(id) { return state.returns.filter(function (r) { return r.id === id; })[0]; }
  function subRecord(id) { return state.subreturns.filter(function (s) { return s.id === id; })[0]; }
  function orderedReturns() {
    return state.conditions.reduce(function (all, c) {
      return all.concat(state.returns.filter(function (r) { return r.condition === c.id; }));
    }, []);
  }
  function returnNumber(r) { return orderedReturns().indexOf(r) + 1; }
  function subsOf(retId) { return state.subreturns.filter(function (s) { return s.ret === retId; }); }
  function returnRef(r) { return CASE_REF + ' R' + returnNumber(r); }
  function subRef(s) { return returnRef(returnRecord(s.ret)) + '.' + (subsOf(s.ret).indexOf(s) + 1); }
  function rank(priority) { return priority ? PRIORITIES.indexOf(priority) : 99; }
  function returnRow(r) {
    var c = condition(r.condition);
    return {
      id: r.id, reference: returnRef(r), name: r.name, condition: c.title, category: r.category || '---',
      priority: r.priority || '---', priorityRank: rank(r.priority), target: r.target, deadline: r.deadline || '---', subs: subsOf(r.id).length
    };
  }
  function linkCount(kind, id) { return state.conditions.filter(function (k) { return k[kind].indexOf(id) > -1; }).length; }

  var ROWS = {
    // With public comments removed, the view is filtered to consultees who
    // have responded: a consultee with no response can't need a condition.
    responses: function () {
      return data.consultees.filter(function (c) { return !NO_COMMENTS || responded(c); }).map(function (c) {
        return {
          id: c.id, name: c.name, status: statusOf(c),
          flag: responded(c) ? state.flags[c.id] || '---' : '---', count: linkCount('responses', c.id), position: POSITIONS[c.id] || '---'
        };
      });
    },
    // The default view hides comments flagged None.
    comments: function () {
      return data.comments.filter(function (c) {
        var flag = state.commentFlags[c.id];
        return state.commentView === 'all' || flagged(flag);
      }).map(function (c) {
        return { id: c.id, name: c.name, received: c.received, flag: state.commentFlags[c.id] || '---', count: linkCount('comments', c.id), position: COMMENT_POSITIONS[c.id] || '---' };
      });
    },
    conditions: function () {
      return state.conditions.map(function (c) {
        return {
          id: c.id, number: numberOf(c), name: c.title, responses: c.responses.length, comments: c.comments.length,
          returns: RETURNS ? state.returns.filter(function (r) { return r.condition === c.id; }).length : 0
        };
      });
    },
    // Every condition marked as needing a return, numbered R1, R2… in
    // condition order. Its name and description are the condition's title and
    // wording, so there is nothing to fill in here.
    returns: function () {
      if (RETURNS) return orderedReturns().map(returnRow);
      return state.conditions.filter(function (c) { return c.needsReturn === 'Yes'; }).map(function (c, i) {
        return {
          id: c.id, reference: CASE_REF + ' R' + (i + 1), name: c.title, category: c.ret.category || '---',
          priority: c.ret.priority || '---', priorityRank: c.ret.priority ? PRIORITIES.indexOf(c.ret.priority) : 99, target: c.ret.target
        };
      });
    },
    'cond-returns': function () {
      return orderedReturns().filter(function (r) { return r.condition === current.record.id; }).map(returnRow);
    },
    'return-subs': function () {
      return subsOf(current.record.id).map(function (s) {
        return { id: s.id, name: subRef(s), reference: subRef(s), description: s.description || '---', priority: s.priority || '---', priorityRank: rank(s.priority), target: s.target, deadline: s.deadline || '---' };
      });
    },
    'cond-responses': function () {
      return current.record.responses.map(function (id) { var c = consultee(id); return { id: id, name: c.name, flag: state.flags[id] || '---' }; });
    },
    'cond-comments': function () {
      return current.record.comments.map(function (id) { var c = comment(id); return { id: id, name: c.name, received: c.received, flag: state.commentFlags[id] || '---', text: c.text }; });
    },
    // On a response or comment: the conditions linked to it, read-only.
    'linked-conditions': function () {
      var kind = current.kind === 'response' ? 'responses' : 'comments';
      return state.conditions.filter(function (c) { return c[kind].indexOf(current.id) > -1; })
        .map(function (c) { return { id: c.id, number: numberOf(c), name: c.title }; });
    }
  };

  // ---------------------------------------------------------------- subgrid

  // A D365 read-only subgrid drawn in HTML, following the grid conventions:
  // select column (where the grid has commands), row and cell hover, click a
  // row to select it, the primary column's link or a double-click opens the
  // record, header sort menu, a tooltip on cut-off cells, the empty state and
  // a Rows / Selected footer.
  var SELECTABLE = { conditions: true, 'cond-returns': true, 'return-subs': true, 'cond-responses': true, 'cond-comments': true, 'linked-conditions': FROM_RECORD };

  function gridState(id, sortKey) {
    if (!state.grids[id]) state.grids[id] = { sort: { key: sortKey, dir: 1 }, selected: [] };
    return state.grids[id];
  }
  function sorted(id, rows) {
    var g = state.grids[id], dir = g.sort.dir;
    var col = COLUMNS[id].filter(function (c) { return c.key === g.sort.key; })[0];
    var key = (col && col.sortBy) || g.sort.key;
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
    if (id === 'conditions' || id === 'cond-returns' || id === 'return-subs') {
      cmds = selected ? (selected === 1 ? cmd('edit', EDIT, 'Edit') : '') + cmd('remove', BIN, 'Remove') : create ? cmd('add', PLUS, create) : '';
    } else if (create) {
      cmds = selected ? cmd('unlink', BIN, 'Remove') : cmd('link', PLUS, create);
    }
    // A subgrid with the OOB view selector shows the view's name as its title.
    if (id === 'comments') title = '<button type="button" class="view-picker" data-view-picker aria-haspopup="menu">' + COMMENT_VIEWS[state.commentView] + CHEVRON + '</button>';
    return '<div class="subgrid-head"><h2>' + title + '</h2><div class="subgrid-commands" data-commands="' + id + '">' + cmds + '</div></div>';
  }
  function cmd(name, icon, label) { return '<button class="command live" type="button" data-cmd="' + name + '">' + icon + label + '</button>'; }

  // ---------------------------------------------------------------- views

  // withSave adds D365's own Save, which keeps the form open. Only the
  // Condition form has it, so it doesn't appear on any task.
  function commands(withSave) {
    return '<div class="commands" role="toolbar" aria-label="Commands">' +
      '<button class="command live" type="button" data-back aria-label="Back">' + BACK + '</button>' +
      '<button class="command" type="button" aria-label="Open in new window, illustration only">' + POPOUT + '</button>' +
      '<span class="divider"></span>' +
      (withSave ? '<button class="command live" type="button" data-save-only>' + SAVE + 'Save</button>' : '') +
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
      '<p class="intro">' + (NO_COMMENTS
        ? 'When you have added your conditions, open each response that needs a condition and link it to the conditions that cover it. You can change whether a response needs a condition or an advisory until the decision is issued.'
        : (FROM_RECORD ? 'Once you have added your conditions, open each response that needs a condition to link it to them. ' : '') +
          'Open a response to change whether it needs a condition or an advisory. You can change this until the decision is issued.') + '</p>' +
      gridHtml('responses', 'Consultee responses', ROWS.responses(), 'name') + '</section>' +
      (NO_COMMENTS ? '' : '<section class="card">' + subgridHead('', 'comments') +
      '<p class="intro">' + (state.commentView === 'all' ? 'Showing every public comment.' : 'Showing only comments that need a condition or an advisory. To see every comment, change the view.') +
      (FROM_RECORD ? ' Once you have added your conditions, open each comment that needs a condition to link it to them.' : '') +
      ' Open a comment to change whether it needs a condition or an advisory.</p>' +
      gridHtml('comments', 'Public comments', ROWS.comments(), 'received') + '</section>') +
      '<section class="card">' + subgridHead('Conditions', 'conditions', 'Add condition') +
      '<p class="intro">' + (NO_COMMENTS
        ? 'Add a condition for each requirement the licence holder must meet. If a condition covers more than one response, add it once and link each response to it. Conditions are numbered in the order you add them. This is the order they will appear in the licence.'
        : 'Add a condition for each thing the licence holder must do. ' +
          (FROM_RECORD ? 'Then link it from each response and comment it addresses.' : 'Select Save on the condition, then add the responses and comments it addresses.')) + '</p>' +
      gridHtml('conditions', 'Conditions', ROWS.conditions(), 'number') + '</section>' +
      '<section class="card">' + subgridHead('Returns', 'returns') +
      '<p class="intro">' + (RETURNS
        ? 'Every return on the conditions is listed here. To add a return, open its condition. To change a return or its sub-returns, open it.'
        : 'Every condition that needs a return is listed here. To change a return\'s category, priority or target date, open its condition.') + '</p>' +
      gridHtml('returns', 'Returns', ROWS.returns(), 'reference') + '</section>' +
      '<section class="card"><h2>Advisories</h2><div class="stack">' +
      (NO_COMMENTS
        ? row('Advisory wording', '', '<textarea class="text" name="advisories" rows="8" aria-label="Advisory wording">' + esc(state.advisories) + '</textarea>')
        : row('Advisories', '', '<textarea class="text" name="advisories" rows="8" aria-label="Advisories">' + esc(state.advisories) + '</textarea><div class="field-hint">These go in the decision letter under other matters. They are not part of the licence.</div>')) +
      '</div></section>' +
      '<section class="card"><h2>Complete task</h2>' +
      row('Select to mark the task as complete', '', '<input class="check" name="complete" type="checkbox"' + (state.complete ? ' checked' : '') + '>') + '</section>';
  }

  // A Condition record's main form: everything on one page. When the
  // licence holder needs to send a return, a business rule shows the
  // return's fields and makes them required.
  function conditionView() {
    var c = current.record, isNew = !condition(c.id), RQ = 'Does the licence holder need to send a return for this condition?';
    view.innerHTML = errorBar() + commands(!FROM_RECORD || RETURNS) +
      header(isNew ? 'New condition' : c.title, 'Condition') +
      '<section class="card"><h2>Condition</h2><div class="stack">' +
      row('Number', LOCK, value(isNew ? '---' : numberOf(condition(c.id)))) +
      row('Title', REQ, '<input class="line" name="title" autocomplete="off" aria-label="Title" value="' + esc(c.title) + '">') +
      row('Condition wording', REQ, '<textarea class="text" name="wording" rows="6" aria-label="Condition wording">' + esc(c.wording) + '</textarea>') +
      (RETURNS ? '' : row(RQ, REQ, choice('needsReturn', RQ, ['Yes', 'No'], c.needsReturn))) +
      (!RETURNS && c.needsReturn === 'Yes'
        ? row('Return category', REQ, choice('category', 'Return category', CATEGORIES, c.ret.category)) +
          row('Return priority', REQ, choice('priority', 'Return priority', PRIORITIES, c.ret.priority)) +
          row('Return target date', REQ, '<input class="date" type="date" name="target" aria-label="Return target date" value="' + esc(c.ret.target) + '">')
        : '') +
      '</div></section>' +
      (RETURNS ? '<section class="card">' + subgridHead('Returns', 'cond-returns', isNew ? '' : 'Add return') +
        (isNew ? '<div class="not-yet">To enable this content, save the record.</div>'
          : '<p class="intro">Add a return for each thing the licence holder must send to the MMO under this condition.</p>' +
            gridHtml('cond-returns', 'Returns', ROWS['cond-returns'](), 'reference')) + '</section>' : '') +
      (FROM_RECORD ? '' :
        linkSection('Consultee responses this condition addresses', 'cond-responses', 'Add response', 'name', isNew) +
        linkSection('Public comments this condition addresses', 'cond-comments', 'Add comment', 'received', isNew));
  }
  // Returns version: a Return record's main form.
  function returnView() {
    var r = current.record, isNew = !returnRecord(r.id), c = condition(r.condition);
    view.innerHTML = errorBar() + commands(true) +
      header(isNew ? 'New return' : returnRef(returnRecord(r.id)), 'Return') +
      '<section class="card"><h2>Return</h2><div class="stack">' +
      row('Reference', LOCK, value(isNew ? '---' : returnRef(returnRecord(r.id)))) +
      row('Condition this return is for', LOCK, value(c.title)) +
      row('Name', REQ, '<input class="line" name="name" autocomplete="off" aria-label="Name" value="' + esc(r.name) + '">') +
      row('Description', REQ, '<textarea class="text" name="description" rows="4" aria-label="Description">' + esc(r.description) + '</textarea>') +
      row('Category', REQ, choice('category', 'Category', CATEGORIES, r.category)) +
      row('Priority', REQ, choice('priority', 'Priority', PRIORITIES, r.priority)) +
      dueRows(r) +
      '</div></section>' +
      '<section class="card">' + subgridHead('Sub-returns', 'return-subs', isNew ? '' : 'Add sub-return') +
      (isNew ? '<div class="not-yet">To enable this content, save the record.</div>'
        : '<p class="intro">If the return is due more than once, add a sub-return for each time it is due, saying what is due that time.</p>' +
          gridHtml('return-subs', 'Sub-returns', ROWS['return-subs'](), 'reference')) + '</section>';
  }
  // A Sub-return record's main form: what is due this time, its priority and
  // its target date.
  function subreturnView() {
    var s = current.record, isNew = !subRecord(s.id), r = returnRecord(s.ret);
    view.innerHTML = errorBar() + commands() +
      header(isNew ? 'New sub-return' : subRef(subRecord(s.id)), 'Sub-return') +
      '<section class="card"><h2>Sub-return</h2><div class="stack">' +
      row('Reference', LOCK, value(isNew ? '---' : subRef(subRecord(s.id)))) +
      row('Return this sub-return is for', LOCK, value(r.name)) +
      row('Description', REQ, '<textarea class="text" name="description" rows="4" aria-label="Description">' + esc(s.description) + '</textarea>') +
      row('Priority', REQ, choice('priority', 'Priority', PRIORITIES, s.priority)) +
      dueRows(s) +
      '</div></section>';
  }
  // Target date or Deadline description: one or the other. A business rule
  // makes both required while both are empty, and neither once one is filled.
  function dueRows(x) {
    var req = !x.target && !(x.deadline || '').trim() ? REQ : '';
    return row('Target date', '<span data-due-req>' + req + '</span>', '<input class="date" type="date" name="target" aria-label="Target date" value="' + esc(x.target) + '">') +
      row('Deadline description', '<span data-due-req>' + req + '</span>', '<input class="line" name="deadline" autocomplete="off" aria-label="Deadline description" value="' + esc(x.deadline || '') + '">');
  }
  function dueEmpty() { return !field('target').value && !field('deadline').value.trim(); }
  function updateDueRequired() {
    var req = dueEmpty() ? REQ : '';
    Array.prototype.forEach.call(view.querySelectorAll('[data-due-req]'), function (el) { el.innerHTML = req; });
  }

  // An N:N subgrid on the condition. Until the condition is saved it shows
  // D365's message instead.
  function linkSection(title, id, create, sortKey, isNew) {
    return '<section class="card">' + subgridHead(title, id, isNew ? '' : create) +
      (isNew ? '<div class="not-yet">To enable this content, save the record.</div>' : gridHtml(id, title, ROWS[id](), sortKey)) + '</section>';
  }
  // On a response or comment: the conditions linked to it. Read-only when
  // linking is done from the condition, otherwise an N:N subgrid.
  // The version with public comments removed uses Greg's wording: "cover" and
  // "link", as on the task, since "Add" there means writing a new condition.
  function linkedConditions(what) {
    var title = NO_COMMENTS ? 'Conditions that cover this response' : 'Conditions that address this ' + what;
    return '<section class="card">' + subgridHead(title, 'linked-conditions', NO_COMMENTS ? 'Link existing condition' : FROM_RECORD ? 'Add existing condition' : '') +
      '<p class="intro">' + (NO_COMMENTS
        ? 'Link the conditions that cover this response. To write a new condition, go to the Draft conditions and advisories task.'
        : FROM_RECORD
        ? 'Add the conditions that address this ' + what + '. To write a new condition, go back to the task.'
        : 'To link a condition, open it from the task and add this ' + what + ' there.') + '</p>' +
      gridHtml('linked-conditions', title, ROWS['linked-conditions'](), 'number') + '</section>';
  }

  // A Consultee record's form opened from this task: the response and the
  // position are read-only, and the flag can still be changed.
  function responseView() {
    var c = consultee(current.id), canFlag = responded(c);
    view.innerHTML = errorBar() + commands() + header(c.name, 'Consultee response') +
      '<section class="card"><h2>Response</h2><div class="stack">' +
      row('Consultation type', LOCK, value(c.type)) +
      row('Response status', LOCK, value(statusOf(c))) +
      (canFlag ? row('Responded by', LOCK, value(c.by)) + row('Date responded', LOCK, value(show(c.received))) + row('Response', LOCK, value(c.response.join('\n\n'), true)) : '') +
      '</div></section>' +
      (canFlag ? '<section class="card"><h2>Your position</h2><div class="stack">' +
        row('What is your position on this response?', LOCK, value(POSITIONS[c.id], true)) +
        row('Will this response need a condition or an advisory?', REQ, choice('flag', 'Will this response need a condition or an advisory?', FLAGS, state.flags[c.id]) +
          (NO_COMMENTS ? '' : '<div class="field-hint">You can change this until the decision is issued.</div>')) +
        '</div></section>' + linkedConditions('response') : '');
  }


  // A Public comment record's form opened from this task: the comment and the
  // position are read-only, and the flag can still be changed.
  function commentView() {
    var c = comment(current.id), Q = 'Will this comment need a condition or an advisory?';
    view.innerHTML = errorBar() + commands() + header(c.name, 'Public comment') +
      '<section class="card"><h2>Comment</h2><div class="stack">' +
      row('Name', LOCK, value(c.name)) +
      row('Date received', LOCK, value(show(c.received))) +
      row('Comment', LOCK, value(c.text, true)) +
      '</div></section>' +
      '<section class="card"><h2>Your position</h2><div class="stack">' +
      row('What is your position on this comment?', LOCK, value(COMMENT_POSITIONS[c.id], true)) +
      row(Q, REQ, choice('flag', Q, FLAGS, state.commentFlags[c.id]) + '<div class="field-hint">You can change this until the decision is issued.</div>') +
      '</div></section>' + linkedConditions('comment');
  }

  // ---------------------------------------------------------------- routing

  // #scenario, #scenario/condition-ID (or condition-new), #scenario/response-ID, #scenario/comment-ID
  function parseHash() {
    var parts = location.hash.slice(1).split('/');
    var scenario = SCENARIOS[parts[0]] ? parts[0] : 'to-do';
    var m = /^(condition|response|comment|return|subreturn)-(.+)$/.exec(parts[1] || '');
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
      commentFlags: Object.assign({}, START_COMMENT_FLAGS),
      commentView: 'flagged',
      conditions: s.conditions.map(function (c) { return Object.assign({}, c, { responses: c.responses.slice(), comments: c.comments.slice(), ret: Object.assign({}, c.ret) }); }),
      returns: s.returns.map(function (r) { return Object.assign({}, r); }),
      subreturns: s.subreturns.map(function (x) { return Object.assign({}, x); }),
      advisories: s.advisories,
      complete: false
    };
    bar.querySelector('input[value="' + LINK + '/' + scenario + '"]').checked = true;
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
      current.record = c ? Object.assign({}, c, { ret: Object.assign({}, c.ret) }) : { id: 'c' + (nextId++), title: '', wording: '', responses: [], comments: [], needsReturn: '', ret: { category: '', priority: '', target: '' } };
      current.dirty = !c;
      // Links are saved straight away (OOB associate), so they belong to the record.
      if (c) { current.record.responses = c.responses; current.record.comments = c.comments; }
      state.grids['cond-responses'] = null; state.grids['cond-comments'] = null; state.grids['cond-returns'] = null;
      conditionView();
    } else if (h.kind === 'return' && RETURNS && (returnRecord(h.id) || condition(h.id.replace(/^new\./, '')))) {
      // #…/return-new.c1 adds a return to condition c1.
      var r = returnRecord(h.id), parent = r ? null : condition(h.id.slice(4));
      current.record = r ? Object.assign({}, r)
        : { id: 'r' + (nextId++), condition: parent.id, name: '', description: '', category: '', priority: '', target: '', deadline: '' };
      current.dirty = !r;
      state.grids['return-subs'] = null;
      returnView();
    } else if (h.kind === 'subreturn' && RETURNS && (subRecord(h.id) || returnRecord(h.id.replace(/^new\./, '')))) {
      // #…/subreturn-new.r3 adds a sub-return to return r3.
      var x = subRecord(h.id), ret = x ? null : returnRecord(h.id.slice(4));
      current.record = x ? Object.assign({}, x) : { id: 's' + (nextId++), ret: ret.id, description: '', priority: '', target: '', deadline: '' };
      current.dirty = !x;
      subreturnView();
    } else if (h.kind === 'response' && consultee(h.id)) {
      state.grids['linked-conditions'] = null;
      responseView();
    } else if (h.kind === 'comment' && comment(h.id)) {
      state.grids['linked-conditions'] = null;
      commentView();
    } else {
      current.kind = 'task';
      taskView();
    }
    view.dataset.view = current.kind;
    window.scrollTo(0, 0);
  }
  function redraw() {
    var y = window.scrollY;
    ({ task: taskView, condition: conditionView, 'return': returnView, subreturn: subreturnView, response: responseView, comment: commentView })[current.kind]();
    window.scrollTo(0, y);
  }

  // ---------------------------------------------------------------- forms

  function field(name) { return view.querySelector('[name="' + name + '"]'); }
  function markUnsaved() { current.dirty = true; var s = view.querySelector('[data-save-state]'); if (s) s.textContent = '- Unsaved'; }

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
  // OOB required-field check: the fields left empty, then the standard message.
  function check(fields) {
    var missing = fields.filter(function (f) {
      var el = field(f[0]), empty = !el.value.trim();
      fieldError(el, empty ? f[1] + ': Required fields must be filled in.' : '');
      return empty;
    }).map(function (f) { return f[1]; });
    byId('error').hidden = missing.length === 0;
    byId('error-text').textContent = missing.length ? missing.join(', ') + ' : Required fields must be filled in.' : '';
    return missing.length === 0;
  }

  // Both required while both are empty.
  function dueRequired() { return dueEmpty() ? [['target', 'Target date'], ['deadline', 'Deadline description']] : []; }

  // Returns true once saved.
  function save() {
    if (current.kind === 'task') {
      state.advisories = field('advisories').value;
      state.complete = field('complete').checked;
      return true;
    }
    if (current.kind === 'condition') {
      var required = [['title', 'Title'], ['wording', 'Condition wording']].concat(RETURNS ? [] : [['needsReturn', 'Return needed']]);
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
    if (current.kind === 'return') {
      if (!check([['name', 'Name'], ['description', 'Description'], ['category', 'Category'], ['priority', 'Priority']].concat(dueRequired()))) return false;
      keepRecordFields();
      var rr = current.record, had = returnRecord(rr.id);
      rr.name = rr.name.trim(); rr.description = rr.description.trim(); rr.deadline = rr.deadline.trim();
      if (had) Object.assign(had, rr); else state.returns.push(rr);
      return true;
    }
    if (current.kind === 'subreturn') {
      if (!check([['description', 'Description'], ['priority', 'Priority']].concat(dueRequired()))) return false;
      keepRecordFields();
      var sr = current.record, was = subRecord(sr.id);
      sr.description = sr.description.trim(); sr.deadline = sr.deadline.trim();
      if (was) Object.assign(was, sr); else state.subreturns.push(sr);
      return true;
    }
    if (current.kind === 'comment') {
      if (!check([['flag', 'Condition or advisory']])) return false;
      state.commentFlags[current.id] = field('flag').value;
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

  // OOB Add existing: the Lookup records pane. Its "Look for records" field
  // is drawn as D365's multi-select: click it to drop down the records, tick
  // records (or Select all), and each pick shows as a tag above the search
  // text. Add links them all. The lookup view lists only the
  // responses and comments flagged for a condition or an advisory, and leaves
  // out ones already linked.
  function openLookup(kind) {
    var isResponse = kind === 'responses', isCondition = kind === 'conditions', picked = [];
    var recordKind = current.kind === 'response' ? 'responses' : 'comments';
    var linked = isCondition
      ? state.conditions.filter(function (c) { return c[recordKind].indexOf(current.id) > -1; }).map(function (c) { return c.id; })
      : current.record[kind];
    var looking = isCondition ? 'Conditions' : isResponse ? 'Consultee responses' : 'Public comments';
    var records = (isCondition
      // A lookup lists each record by its name only, as D365 does.
      ? state.conditions.map(function (c) { return { id: c.id, name: c.title, detail: '' }; })
      : isResponse
      ? data.consultees.filter(function (c) { return responded(c) && flagged(state.flags[c.id]); })
        .map(function (c) { return { id: c.id, name: c.name, detail: state.flags[c.id] + ' · ' + c.type }; })
      : data.comments.filter(function (c) { return flagged(state.commentFlags[c.id]); })
        .map(function (c) { return { id: c.id, name: c.name, detail: state.commentFlags[c.id] + ' · ' + show(c.received) + ' · ' + c.text }; })
    ).filter(function (r) { return linked.indexOf(r.id) === -1; });
    function byRecord(id) { return records.filter(function (r) { return r.id === id; })[0]; }

    overlay.innerHTML = '<div class="scrim" data-close></div><div class="pane" role="dialog" aria-modal="true" aria-labelledby="pane-title">' +
      '<div class="pane-head"><h2 id="pane-title">Lookup records</h2><button class="pane-close" type="button" aria-label="Close" data-close>✕</button></div>' +
      '<div class="pane-body"><div class="label-above">Look for records</div>' +
      '<div class="lk"><div class="lk-box" data-box><div class="lk-tags" data-tags></div>' +
      '<div class="lk-line"><input class="lk-input" type="text" aria-label="Look for ' + looking + '" placeholder="Select or search options" autocomplete="off" data-q>' +
      '<span class="lk-chevron" aria-hidden="true">' + CHEVRON + '</span></div></div>' +
      '<div class="lk-flyout" role="listbox" aria-multiselectable="true" data-flyout hidden></div></div></div>' +
      '<div class="pane-foot"><button class="btn primary" type="button" data-add disabled>Add</button><button class="btn" type="button" data-close>Cancel</button></div></div>';
    var pane = overlay.querySelector('.pane'), input = pane.querySelector('[data-q]'), flyout = pane.querySelector('[data-flyout]');

    function drawTags() {
      var tags = pane.querySelector('[data-tags]');
      tags.innerHTML = picked.map(function (id) {
        return '<span class="lk-tag">' + esc(byRecord(id).name) + '<button type="button" aria-label="Remove ' + esc(byRecord(id).name) + '" data-untag="' + id + '">' + CROSS + '</button></span>';
      }).join('');
      tags.hidden = !picked.length;
      pane.querySelector('[data-add]').disabled = !picked.length;
    }
    function closeFlyout() { flyout.hidden = true; pane.querySelector('.lk').classList.remove('open'); }
    function drawFlyout() {
      var q = input.value.trim().toLowerCase();
      var found = records.filter(function (r) { return !q || (r.name + ' ' + r.detail).toLowerCase().indexOf(q) > -1; });
      var all = found.length > 0 && found.every(function (r) { return picked.indexOf(r.id) > -1; });
      flyout.innerHTML = found.length
        ? '<button type="button" class="lk-option lk-all" data-pick-all><span class="lk-box-tick' + (all ? ' on' : '') + '" aria-hidden="true">' + TICK + '</span>Select all<span class="lk-count">' + found.length + ' items</span></button>' +
          found.map(function (r) {
            var on = picked.indexOf(r.id) > -1;
            return '<button type="button" class="lk-option' + (on ? ' on' : '') + '" role="option" aria-selected="' + on + '" data-pick="' + r.id + '">' +
              '<span class="lk-box-tick' + (on ? ' on' : '') + '" aria-hidden="true">' + TICK + '</span><span class="lk-text">' + esc(r.name) + (r.detail ? '<span class="lk-detail"> · ' + esc(r.detail) + '</span>' : '') + '</span></button>';
          }).join('')
        : '<div class="lk-none">No records found</div>';
      flyout.hidden = false;
      pane.querySelector('.lk').classList.add('open');
    }
    pane.addEventListener('click', function (ev) {
      var t = ev.target;
      var untag = t.closest('[data-untag]');
      if (untag) { picked.splice(picked.indexOf(untag.dataset.untag), 1); drawTags(); if (!flyout.hidden) drawFlyout(); return; }
      var pick = t.closest('[data-pick]');
      if (pick) {
        var at = picked.indexOf(pick.dataset.pick);
        if (at > -1) picked.splice(at, 1); else picked.push(pick.dataset.pick);
        drawTags(); drawFlyout(); input.focus();
        return;
      }
      if (t.closest('[data-pick-all]')) {
        var q = input.value.trim().toLowerCase();
        var shown = records.filter(function (r) { return !q || (r.name + ' ' + r.detail).toLowerCase().indexOf(q) > -1; }).map(function (r) { return r.id; });
        var every = shown.every(function (id) { return picked.indexOf(id) > -1; });
        if (every) picked = picked.filter(function (id) { return shown.indexOf(id) === -1; });
        else shown.forEach(function (id) { if (picked.indexOf(id) === -1) picked.push(id); });
        drawTags(); drawFlyout(); input.focus();
        return;
      }
      if (t.closest('[data-box]')) {
        input.focus();
        if (!flyout.hidden && !t.closest('[data-q]')) return closeFlyout();
        return drawFlyout();
      }
      if (!t.closest('[data-flyout]')) closeFlyout();
    });
    input.addEventListener('input', drawFlyout);
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !flyout.hidden) { ev.stopPropagation(); closeFlyout(); }
      if (ev.key === 'Backspace' && !input.value && picked.length) { picked.pop(); drawTags(); if (!flyout.hidden) drawFlyout(); }
    });
    pane.querySelector('[data-add]').addEventListener('click', function () {
      picked.forEach(function (id) { if (isCondition) condition(id)[recordKind].push(current.id); else linked.push(id); });
      closeOverlay();
      redraw();
    });
    // The list stays closed until the field is clicked.
    drawTags();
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

  // Removing a return removes its sub-returns (OOB cascade delete).
  function removeReturns(ids) {
    state.returns = state.returns.filter(function (r) { return ids.indexOf(r.id) === -1; });
    state.subreturns = state.subreturns.filter(function (s) { return ids.indexOf(s.ret) === -1; });
  }
  function runCommand(name, gridId) {
    var grid = state.grids[gridId] || { selected: [] };
    var sel = grid.selected;
    if (gridId === 'conditions') {
      if (name === 'add') return go(scenarioName + '/condition-new');
      if (name === 'edit') return openRow(gridId, sel[0]);
      if (name === 'remove') {
        var n = sel.length;
        return confirmDialog(n === 1 ? 'Remove this condition?' : 'Remove ' + n + ' conditions?',
          'The conditions after ' + (n === 1 ? 'it' : 'them') + ' will be renumbered.' + (RETURNS ? ' ' + (n === 1 ? 'Its' : 'Their') + ' returns and sub-returns will be removed too.' : ''),
          function () {
            state.conditions = state.conditions.filter(function (c) { return sel.indexOf(c.id) === -1; });
            removeReturns(state.returns.filter(function (r) { return sel.indexOf(r.condition) > -1; }).map(function (r) { return r.id; }));
            grid.selected = [];
          });
      }
    }
    if (gridId === 'cond-returns') {
      if (name === 'add') return go(scenarioName + '/return-new.' + current.record.id);
      if (name === 'edit') return openRow(gridId, sel[0]);
      if (name === 'remove') {
        return confirmDialog(sel.length === 1 ? 'Remove this return?' : 'Remove ' + sel.length + ' returns?',
          'Its sub-returns will be removed too, and the returns after it will be renumbered.',
          function () { removeReturns(sel); grid.selected = []; });
      }
      return;
    }
    if (gridId === 'return-subs') {
      if (name === 'add') return go(scenarioName + '/subreturn-new.' + current.record.id);
      if (name === 'edit') return openRow(gridId, sel[0]);
      if (name === 'remove') {
        return confirmDialog(sel.length === 1 ? 'Remove this sub-return?' : 'Remove ' + sel.length + ' sub-returns?',
          'The sub-returns after it will be renumbered.',
          function () { state.subreturns = state.subreturns.filter(function (s) { return sel.indexOf(s.id) === -1; }); grid.selected = []; });
      }
      return;
    }
    if (gridId === 'linked-conditions') {
      var from = current.kind === 'response' ? 'responses' : 'comments';
      if (name === 'link') return openLookup('conditions');
      if (name === 'unlink') {
        return confirmDialog(sel.length === 1 ? 'Remove this link?' : 'Remove ' + sel.length + ' links?',
          (sel.length === 1 ? 'The condition' : 'The conditions') + ' will no longer be linked to this ' + current.kind + '. Nothing is deleted.',
          function () {
            sel.forEach(function (id) { var k = condition(id); k[from] = k[from].filter(function (r) { return r !== current.id; }); });
            grid.selected = [];
          });
      }
      return;
    }
    var kind = gridId === 'cond-responses' ? 'responses' : 'comments', noun = kind === 'responses' ? 'response' : 'comment';
    if (name === 'link') return openLookup(kind);
    if (name === 'unlink') {
      return confirmDialog(sel.length === 1 ? 'Remove this link?' : 'Remove ' + sel.length + ' links?',
        'The condition will no longer be linked to ' + (sel.length === 1 ? 'this ' + noun : 'these ' + kind) + '. Nothing is deleted.',
        function () {
          var kept = current.record[kind].filter(function (id) { return sel.indexOf(id) === -1; });
          current.record[kind].length = 0;
          Array.prototype.push.apply(current.record[kind], kept);
          grid.selected = [];
        });
    }
  }

  function openRow(gridId, id) {
    var hash = {
      responses: '/response-', comments: '/comment-', conditions: '/condition-', returns: RETURNS ? '/return-' : '/condition-',
      'cond-returns': '/return-', 'return-subs': '/subreturn-',
      'cond-responses': '/response-', 'cond-comments': '/comment-', 'linked-conditions': '/condition-'
    }[gridId];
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
  // The OOB view selector, drawn in the same menu.
  function openViewMenu(button) {
    menu.innerHTML = Object.keys(COMMENT_VIEWS).map(function (k) {
      return '<button type="button" role="menuitemradio" aria-checked="' + (state.commentView === k) + '" data-view="' + k + '">' + COMMENT_VIEWS[k] + '</button>';
    }).join('');
    menu.dataset.grid = 'views';
    var r = button.getBoundingClientRect();
    menu.style.left = (r.left + window.scrollX) + 'px';
    menu.style.top = (r.bottom + window.scrollY + 4) + 'px';
    menu.hidden = false;
  }
  menu.addEventListener('click', function (ev) {
    var pick = ev.target.closest('[data-view]');
    if (pick) { state.commentView = pick.dataset.view; state.grids.comments = null; closeSortMenu(); return redraw(); }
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
  // Returns version: keep what's typed on a return or sub-return.
  function keepRecordFields() {
    var names = { 'return': ['name', 'description', 'category', 'priority', 'target', 'deadline'], subreturn: ['description', 'priority', 'target', 'deadline'] }[current.kind];
    (names || []).forEach(function (f) { current.record[f] = field(f).value; });
  }
  function keepConditionFields() {
    keepRecordFields();
    if (current.kind !== 'condition') return;
    ['title', 'wording', 'needsReturn'].forEach(function (f) { if (field(f)) current.record[f] = field(f).value; });
    if (field('category')) current.record.ret = { category: field('category').value, priority: field('priority').value, target: field('target').value };
  }

  view.addEventListener('click', function (ev) {
    var t = ev.target;
    if (t.closest('[data-back]')) return leave();
    if (t.closest('[data-save]')) { if (save()) leave(); return; }
    if (t.closest('[data-save-only]')) {
      // Save keeps the condition or return open. A new one gets its number,
      // and its subgrids can now be used.
      if (save()) {
        history.replaceState(null, '', '#' + scenarioName + '/' + current.kind + '-' + current.record.id);
        route();
      }
      return;
    }
    var c = t.closest('[data-cmd]');
    if (c) { keepTaskFields(); keepConditionFields(); return runCommand(c.dataset.cmd, c.closest('[data-commands]').dataset.commands); }
    var picker = t.closest('[data-view-picker]');
    if (picker) { ev.stopPropagation(); keepTaskFields(); return menu.hidden || menu.dataset.grid !== 'views' ? openViewMenu(picker) : closeSortMenu(); }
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
    var due = ev.target.name === 'target' || ev.target.name === 'deadline';
    if (due) updateDueRequired();
    if (!byId('error') || byId('error').hidden) return;
    if (ev.target.value.trim() && ev.target.closest('.fields')) {
      fieldError(ev.target);
      // Filling either one clears the required error on both.
      if (due) { fieldError(field('target')); fieldError(field('deadline')); }
    }
  });
  view.addEventListener('change', function (ev) {
    if (!ev.target.name) return;
    markUnsaved();
    if (ev.target.name === 'target' || ev.target.name === 'deadline') updateDueRequired();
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

  bar.addEventListener('change', function (ev) {
    // Values are "version/scenario". Switching version reloads the page.
    var parts = bar.querySelector('[name="scenario"]:checked').value.split('/'), scenario = parts[1];
    if (parts[0] !== LINK) { location.href = location.pathname + (parts[0] === 'returns' ? '' : '?link=' + parts[0]) + '#' + scenario; return; }
    reset(scenario);
    if (location.hash === '#' + scenario) route(); else go(scenario);
  });
  // Help tray (a mockup control): each way of linking has its own
  // button on the bar, which shows that way's steps.
  var READ = [
    'Read the <b>Consultee responses</b> and the <b>Comments needing a condition or advisory</b>. To see every comment, change the view.',
    'If a response or comment needs a different flag, open it, change <b>Will this … need a condition or an advisory?</b> and select <b>Save and close</b>.'
  ];
  var WRITE = [
    'Select <b>Add condition</b>. Enter the <b>Title</b> and <b>Condition wording</b>, and answer <b>Does the licence holder need to send a return for this condition?</b>',
    'If a return is needed, select <b>Yes</b>, then fill in <b>Return category</b>, <b>Return priority</b> and <b>Return target date</b>. Once you save the condition, its return appears in the <b>Returns</b> grid on the task.'
  ];
  var FINISH = [
    'Check the <b>Returns</b> grid. Each return should have the right category, priority and target date. To change one, open it.',
    'Check the <b>Linked conditions</b> column on the task. A response or comment that needs a condition but shows 0 is not covered yet.',
    'Write the <b>Advisories</b>. They go in the decision letter, not the licence.',
    'Select <b>Select to mark the task as complete</b>, then <b>Save and close</b>.'
  ];
  // Each way's steps, in sections.
  var HELP = {
    returns: {
      title: 'Linking from each response, with returns',
      sections: [
        { heading: 'Read the responses', steps: [
          'Read the <b>Consultee responses</b>.',
          'If a response needs a different flag, open it, change <b>Will this response need a condition or an advisory?</b> and select <b>Save and close</b>.'
        ] },
        { heading: 'Write the conditions and their returns', steps: [
          'Select <b>Add condition</b>. Enter the <b>Title</b> and <b>Condition wording</b>, then select <b>Save</b>.',
          'If the licence holder must send something under this condition, select <b>Add return</b> under <b>Returns</b>. Enter its <b>Name</b> and <b>Description</b>.',
          'Fill in <b>Category</b> and <b>Priority</b>. Enter a <b>Target date</b>, or if you can\'t give a date, a <b>Deadline description</b>. Then select <b>Save</b>. The return gets its reference.',
          'If the return is due more than once, select <b>Add sub-return</b> under <b>Sub-returns</b>. Describe what is due that time, fill in its priority and its target date or deadline description, and select <b>Save and close</b>. Repeat for each time it is due.',
          'Select <b>Save and close</b> on the return. Add any other returns the condition needs, then select <b>Save and close</b> on the condition. Repeat for each condition.'
        ] },
        { heading: 'Link them from each response', steps: [
          'Open each response that needs a condition. Under <b>Conditions that cover this response</b>, select <b>Link existing condition</b>.',
          'Select the field to open the list, tick the conditions that cover the response, then select <b>Add</b>. Select <b>Save and close</b>.'
        ] },
        { heading: 'Finish', steps: [
          'Check the <b>Returns</b> grid on the task. Each return should have the right category, priority, and target date or deadline description. To change one, open it.',
          'Check the <b>Linked conditions</b> column on the task. A response that needs a condition but shows 0 is not covered yet.',
          'Write the <b>Advisory wording</b>.',
          FINISH[3]
        ] }
      ],
      // Background for testers and the team, after the numbered steps.
      notes: [
        { heading: 'Responses in this mockup', intro: 'The responses cover every answer to <b>Will this response need a condition or an advisory?</b>', items: [
          '<b>Condition</b>: Environment Agency, and Hayle Marine Management Organisation Coastal Office.',
          '<b>Advisory</b>: Cornwall Inshore Fisheries and Conservation Authority.',
          '<b>Condition and advisory</b>: Maritime and Coastguard Agency.',
          '<b>None</b>: Historic England, which was asked for advice, and Cornwall Council, which was only told about the application but responded anyway.',
          'Natural England was asked for advice and did not respond. It is not in the grid, because only a response can need a condition.'
        ] },
        { heading: 'Rules for completing the task', intro: 'These run when you mark the task as complete. They are agreed but not built in this mockup.', items: [
          'Every response that needs a <b>Condition</b>, or a <b>Condition and advisory</b>, must have at least one linked condition.',
          'If any response needs an <b>Advisory</b>, or a <b>Condition and advisory</b>, the <b>Advisory wording</b> must be filled in.',
          'A response that needs only an <b>Advisory</b> does not need a linked condition. Advisories go in the Advisory wording, not on the responses.',
          'A response that needs <b>None</b> needs nothing.'
        ] }
      ]
    },
    response: {
      title: 'Linking from each response',
      sections: [
        { heading: 'Read the responses', steps: [
          'Read the <b>Consultee responses</b>.',
          'If a response needs a different flag, open it, change <b>Will this response need a condition or an advisory?</b> and select <b>Save and close</b>.'
        ] },
        { heading: 'Write the conditions', steps: WRITE.concat(['Select <b>Save and close</b>. Repeat for each condition.']) },
        { heading: 'Link them from each response', steps: [
          'Open each response that needs a condition. Under <b>Conditions that cover this response</b>, select <b>Link existing condition</b>.',
          'Select the field to open the list, tick the conditions that cover the response, then select <b>Add</b>. Select <b>Save and close</b>.'
        ] },
        { heading: 'Finish', steps: [
          FINISH[0],
          'Check the <b>Linked conditions</b> column on the task. A response that needs a condition but shows 0 is not covered yet.',
          'Write the <b>Advisory wording</b>.',
          FINISH[3]
        ] }
      ]
    },
    condition: {
      title: 'Linking from the condition',
      sections: [
        { heading: 'Read the responses and comments', steps: READ },
        { heading: 'Write and link each condition', steps: WRITE.concat([
          'Select <b>Save</b>. The condition stays open, gets its number, and the grids under it can now be used.',
          'Under <b>Consultee responses this condition addresses</b>, select <b>Add response</b>. Select the field to open the list, tick the responses the condition covers, then select <b>Add</b>.',
          'Under <b>Public comments this condition addresses</b>, do the same with <b>Add comment</b>.',
          'Select <b>Save and close</b>. Repeat for each condition.'
        ]) },
        { heading: 'Finish', steps: FINISH }
      ]
    },
    record: {
      title: 'Linking from each response and comment',
      sections: [
        { heading: 'Read the responses and comments', steps: READ },
        { heading: 'Write the conditions', steps: WRITE.concat(['Select <b>Save and close</b>. Repeat for each condition.']) },
        { heading: 'Link them from each response and comment', steps: [
          'Open each response that needs a condition. Under <b>Conditions that address this response</b>, select <b>Add existing condition</b>.',
          'Select the field to open the list, tick the conditions that cover the response, then select <b>Add</b>. Select <b>Save and close</b>.',
          'Do the same for each comment in <b>Comments needing a condition or advisory</b>.'
        ] },
        { heading: 'Finish', steps: FINISH }
      ]
    }
  };
  function list(steps, start) { return '<ol start="' + start + '">' + steps.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ol>'; }
  var helpTray = byId('help'), helpButtons = bar.querySelectorAll('[data-help]'), helpShown = null;
  function showHelp(way) {
    helpShown = way;
    helpButtons.forEach(function (b) {
      var on = b.dataset.help === way;
      b.setAttribute('aria-expanded', String(on));
      b.textContent = on ? 'Hide help' : 'Help';
    });
    helpTray.hidden = !way;
    if (!way) return;
    var h = HELP[way];
    helpTray.style.top = bar.getBoundingClientRect().bottom + 'px';
    byId('help-title').textContent = h.title;
    var n = 1;
    byId('help-body').innerHTML = h.sections.map(function (sec) {
      var html = '<h3>' + sec.heading + '</h3>' + list(sec.steps, n);
      n += sec.steps.length;
      return html;
    }).join('') + (h.notes || []).map(function (sec) {
      return '<h3>' + sec.heading + '</h3>' + (sec.intro ? '<p>' + sec.intro + '</p>' : '') +
        '<ul>' + sec.items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>';
    }).join('');
    byId('help-close').focus();
  }
  helpButtons.forEach(function (b) { b.addEventListener('click', function () { showHelp(helpShown === b.dataset.help ? null : b.dataset.help); }); });
  byId('help-close').addEventListener('click', function () {
    var was = helpShown;
    showHelp(null);
    bar.querySelector('[data-help="' + was + '"]').focus();
  });
  // Capture, so an open record pane closes first and the tray only on the next Escape.
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && helpShown && !overlay.innerHTML) showHelp(null); }, true);

  // How many records deep we are, so the back arrow can return to the last one.
  var depth = 0;
  window.addEventListener('hashchange', function () { depth++; route(); });

  // The responses and comments come from the Bude consultation data on CDP.
  fetch('/cdp/consultation-responses-bude.json').then(function (r) { return r.json(); }).then(function (json) {
    if (NO_COMMENTS) json.consultees.push(EXTRA_CONSULTEE);
    data.consultees = json.consultees.map(function (c) { return Object.assign({}, c, { received: c.day ? addDays(STARTED, c.day) : '' }); });
    data.comments = json.comments.map(function (c, i) { return Object.assign({}, c, { id: 'comment-' + (i + 1), received: addDays(STARTED, c.day) }); });
    route();
  });
})();
