// The Consultation responses tab: the consultees' responses and the public's
// comments as they arrive from CDP, read-only. Cases with made-up responses
// (Hayling, MLA/2026/10006, and the closed-consultation case) load them from
// consultation-responses-<application>.json; the consultees, responses and
// comments are made up for the GOV.UK prototype's applications.
//
// The case passes in when the consultation started, the consultee period in
// days and its consultee closing date on the hash
// (#started=YYYY-MM-DD&period=14&closing=YYYY-MM-DD), as the closing date
// moves when the caseworker extends it, plus &case=<application> for a case
// with made-up responses. Any other case that has just started
// consultation passes its consultees instead (&consultees=<JSON list of
// { name, type, asked }>): nobody has responded yet and there are no public
// comments. The case works its dates out from
// today (Hayling mid-consultation, Bude closed).
// Responses and comments are dated in days after the start, and only show once
// that day has come. Consultees can't respond after the closing date, so one
// who hasn't is Did not respond once it has passed, and Awaiting response until
// then. Extending the closing date puts them back to Awaiting response.
// The design exploration this came from, with its other layout and scenarios,
// is public/mockups/consultation-responses.
(function () {
  var DID_NOT_RESPOND = 'Did not respond';
  // Consultees have 14 days to respond, as in consultation v2. The site notice
  // stays up for 21 days (LCML v4 site notice page), and public comments close
  // 21 days after it goes up, as on public register v1. The notice is taken as
  // going up the day the consultation starts.
  var DEFAULT_PERIOD_DAYS = 14;
  var COMMENTS_DAYS = 21;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];

  // Each application's consultees, responses and comments are in
  // consultation-responses-<application>.json, passed in as &case=<application>.
  // In a consultee: day = the response came in this many days after the
  // consultation started; no day = not responded yet; status = a fixed status
  // (No response needed). The same file feeds the Review consultation responses
  // task in MAS, standing in for the integration that copies each response in.
  var CONSULTEES = [];
  var COMMENTS = [];

  // A case with made-up responses passes its application and the data is
  // fetched. Any other case that has just started consultation passes its
  // consultees: nobody has responded yet and there are no public comments.
  function loadCase(done) {
    var app = /[#&]case=([a-z]+)/.exec(location.hash);
    if (app) {
      fetch('consultation-responses-' + app[1] + '.json')
        .then(function (r) { return r.json(); })
        .then(function (data) {
          CONSULTEES = data.consultees;
          COMMENTS = data.comments;
          // A to Z, as the consultee grid on Prepare for consultation sorts
          // them. The overview table follows this order, and the nav too.
          CONSULTEES.sort(function (a, b) { return a.name.localeCompare(b.name); });
          done();
        });
      return;
    }
    var match = /[#&]consultees=([^&]*)/.exec(location.hash);
    var passed = null;
    try { passed = match && JSON.parse(decodeURIComponent(match[1])); } catch (e) { passed = null; }
    CONSULTEES = (Array.isArray(passed) ? passed : []).map(function (c, i) {
      return { id: 'c' + i, name: c.name, type: c.type, asked: c.asked || '' };
    });
    COMMENTS = [];
    done();
  }

  var page = document.getElementById('page');

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  // Responded once the response's day has come, as long as that was by the
  // closing date. Anyone still waiting once it has passed did not respond.
  function statusOf(c) {
    if (c.status) return c.status;
    if (arrived(c) && addDays(started(), c.day) <= closing()) return 'Responded';
    return today() > closing() ? DID_NOT_RESPOND : 'Awaiting response';
  }
  function arrived(item) {
    return item.day != null && addDays(started(), item.day) <= today();
  }
  function dayDate(item) {
    return longDate(addDays(started(), item.day));
  }

  function iso(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function addDays(isoDate, days) {
    var p = isoDate.split('-');
    return iso(new Date(+p[0], p[1] - 1, +p[2] + days));
  }
  function today() {
    return iso(new Date());
  }
  function hashDate(name) {
    var match = new RegExp('[#&]' + name + '=(\\d{4}-\\d{2}-\\d{2})').exec(location.hash);
    return match && match[1];
  }
  function started() {
    return hashDate('started') || addDays(today(), -11);
  }
  function periodDays() {
    var match = /[#&]period=(\d+)/.exec(location.hash);
    return match ? +match[1] : DEFAULT_PERIOD_DAYS;
  }
  function originalClosing() {
    return addDays(started(), periodDays());
  }
  function closing() {
    return hashDate('closing') || originalClosing();
  }
  function longDate(iso) {
    var p = iso.split('-');
    return +p[2] + ' ' + MONTHS[p[1] - 1] + ' ' + p[0];
  }

  function tag(status) {
    var mod = { 'Awaiting response': 'awaiting', Responded: 'responded', 'Did not respond': 'overdue' }[status];
    return '<span class="tag' + (mod ? ' tag--' + mod : '') + '">' + esc(status) + '</span>';
  }

  function commentsFor() {
    return COMMENTS.filter(arrived);
  }

  function field(label, value) {
    return '<div class="field"><dt class="field__label">' + esc(label) +
      '</dt><dd class="field__value">' + value + '</dd></div>';
  }

  // A document, shown as on the other CDP tabs: a download icon and the file
  // name. A dead link here, as on the WFD tab.
  function docLink(name) {
    return '<a class="doc-link" href="#" onclick="return false;" style="display: inline-flex; align-items: center; gap: 2px; line-height: 1;">' +
      '<svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true" style="display: block; flex-shrink: 0;">' +
      '<line x1="10" y1="2.6" x2="10" y2="12.4" stroke="currentColor" stroke-width="1.2" />' +
      '<polyline points="6,8.6 10,12.6 14,8.6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />' +
      '<line x1="3.6" y1="16.4" x2="16.4" y2="16.4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />' +
      '</svg><span>' + esc(name) + '</span></a>';
  }

  function paragraphs(list) {
    return list.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
  }

  function summary() {
    var advice = CONSULTEES.filter(function (c) { return c.type === 'Request for advice'; });
    var notified = CONSULTEES.filter(function (c) { return c.type !== 'Request for advice'; });
    function count(list) {
      return list.filter(function (c) { return statusOf(c) === 'Responded'; }).length + ' of ' + list.length + ' responded';
    }
    var overdue = advice.filter(function (c) { return statusOf(c) === DID_NOT_RESPOND; }).length;
    var due = closing() !== originalClosing()
      ? esc(longDate(closing())) + ' (extended from ' + esc(longDate(originalClosing())) + ')'
      : esc(longDate(originalClosing()));
    if (today() > closing()) due += ' (passed)';
    // Dates first, then the responses.
    return '<dl class="fields consult__summary">' +
      field('Consultation started', esc(longDate(started()))) +
      field('Consultee closing date', due) +
      field('Public comments close', esc(longDate(addDays(started(), COMMENTS_DAYS)))) +
      field('Requests for advice', esc(count(advice)) + (overdue ? ', ' + overdue + ' did not respond' : '')) +
      field('Application notifications', esc(count(notified))) +
      field('Public comments', commentsFor().length + ' received') +
      '</dl>';
  }

  function table() {
    if (!CONSULTEES.length) return '<p class="consult__empty">There are no consultees on this case.</p>';
    var rows = CONSULTEES.map(function (c) {
      return '<tr><td><button type="button" class="consult__link" data-go="' + c.id + '">' + esc(c.name) + '</button></td>' +
        '<td>' + esc(c.type) + '</td><td>' + tag(statusOf(c)) + '</td>' +
        '<td>' + (statusOf(c) === 'Responded' ? esc(dayDate(c)) : '') + '</td></tr>';
    }).join('');
    return '<div class="consult__table-wrap"><table class="consult__table">' +
      '<thead><tr><th scope="col">Organisation</th><th scope="col">Consultation type</th><th scope="col">Response status</th><th scope="col">Date responded</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>';
  }

  function consultee(c, headingTag) {
    var status = statusOf(c);
    var fields = field('Consultation type', esc(c.type));
    if (c.asked) fields += field('Advice requested', esc(c.asked));
    // Plain text here: a tinted badge is hard to see on the grey value box.
    fields += field('Response status', esc(status));
    if (status === 'Responded') {
      fields += field('Responded by', esc(c.by));
      fields += field('Date responded', esc(dayDate(c)));
      fields += field('Response', paragraphs(c.response));
      if (c.document) fields += field('Supporting document', docLink(c.document));
    }
    return '<article class="consult__item" id="item-' + c.id + '">' +
      '<' + headingTag + ' class="consult__item-title" tabindex="-1">' + esc(c.name) + '</' + headingTag + '>' +
      '<dl class="fields">' + fields + '</dl></article>';
  }

  function comments(headingTag) {
    if (!commentsFor().length) return '<p class="consult__empty">No public comments have been received yet.</p>';
    return commentsFor().map(function (c) {
      return '<article class="consult__item">' +
        '<' + headingTag + ' class="consult__item-title">' + esc(c.name) + '</' + headingTag + '>' +
        '<dl class="fields">' + field('Date received', esc(dayDate(c))) + field('Email address', esc(c.email)) +
        field('Comment', paragraphs([c.text])) + '</dl></article>';
    }).join('');
  }

  // The nav/detail pattern from Marine plan policies and Other permissions.
  function withNav() {
    // Names only, as the overview table shows who has responded. The one
    // exception is Did not respond, the case where the caseworker may need to act.
    function link(target, label, overdue) {
      return '<button type="button" class="mpp__link" data-target="' + target + '">' + esc(label) +
        (overdue ? '<span class="consult__overdue">' + DID_NOT_RESPOND + '</span>' : '') + '</button>';
    }
    function group(title, type) {
      var list = CONSULTEES.filter(function (c) { return c.type === type; });
      if (!list.length) return '';
      return '<div class="mpp__group"><h2 class="mpp__group-title">' + title + '</h2>' +
        list.map(function (c) {
          return link('pane-' + c.id, c.name, statusOf(c) === DID_NOT_RESPOND);
        }).join('') + '</div>';
    }
    var nav = '<nav class="mpp__nav" aria-label="Consultation responses">' +
      '<div class="mpp__group">' + link('pane-overview', 'Overview') + '</div>' +
      group('Requests for advice', 'Request for advice') +
      group('Application notifications', 'Application notification') +
      '<div class="mpp__group"><h2 class="mpp__group-title">Public</h2>' +
      link('pane-comments', 'Public comments (' + commentsFor().length + ')') + '</div></nav>';
    var panes = '<div class="consult__pane" id="pane-overview"><h2 class="mpp__detail-title" tabindex="-1">Overview</h2>' +
      summary() + table() + '</div>' +
      CONSULTEES.map(function (c) {
        return '<div class="consult__pane consult__pane--consultee" id="pane-' + c.id + '" hidden>' + consultee(c, 'h2') + '</div>';
      }).join('') +
      '<div class="consult__pane" id="pane-comments" hidden><h2 class="mpp__detail-title" tabindex="-1">Public comments</h2>' +
      comments('h3') + '</div>';
    return '<h1 class="section__title">Consultation responses</h1><div class="mpp">' + nav +
      '<section class="mpp__detail">' + panes + '</section></div>';
  }

  function selectPane(target, moveFocus) {
    Array.prototype.forEach.call(page.querySelectorAll('.mpp__link'), function (l) {
      l.classList.toggle('mpp__link--active', l.dataset.target === target);
    });
    Array.prototype.forEach.call(page.querySelectorAll('.consult__pane'), function (p) {
      p.hidden = p.id !== target;
    });
    var heading = moveFocus && page.querySelector('#' + target + ' [tabindex="-1"]');
    if (heading) {
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    }
  }

  page.addEventListener('click', function (e) {
    var navLink = e.target.closest('.mpp__link');
    if (navLink) return selectPane(navLink.dataset.target, true);
    var go = e.target.closest('[data-go]');
    if (go) selectPane('pane-' + go.dataset.go, true);
  });

  function render() {
    loadCase(function () {
      page.innerHTML = withNav();
      selectPane('pane-overview', false);
      window.scrollTo(0, 0);
    });
  }

  window.addEventListener('hashchange', render);
  render();
})();
