// Password page for the hosted prototype, in the same way as the GOV.UK
// Prototype Kit: a normal web page and form, then a cookie that remembers the
// browser for 30 days. It replaces the browser's Basic Auth pop-up, which some
// corporate networks and browsers block.
//
// The password is the Heroku config var PASSWORD and never reaches the browser:
// the cookie holds a hash of it, so changing the password signs everyone out.
// With no PASSWORD set (running locally) the prototype stays open.

import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createHash, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const COOKIE = 'mas-prototype-password';
const MAX_AGE = 30 * 24 * 60 * 60 * 1000;
const FORM_PATH = '/prototype-password';
// Shown on the password page itself, so they must load without the password.
const OPEN_PATHS = new Set([FORM_PATH, '/images/Marine_Management_Organisation_logo.svg', '/favicon.ico']);

const template = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'password.html'), 'utf8');

const hash = value => createHash('sha256').update(value).digest('hex');

const sameText = (a, b) => {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
};

const escapeHtml = value => value.replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);

// Only go back to a page on this site, never to another site.
const safeReturnUrl = value =>
  typeof value === 'string' && /^\/(?![/\\])/.test(value) && !/[\s\\]/.test(value) ? value : '/';

const cookieFrom = req => {
  const pair = (req.headers.cookie || '').split(';').map(part => part.trim()).find(part => part.startsWith(`${COOKIE}=`));
  return pair ? decodeURIComponent(pair.slice(COOKIE.length + 1)) : '';
};

const renderPage = (res, returnUrl, error) => {
  const message = error === 'empty' ? 'Enter the password' : error === 'wrong' ? 'The password is not correct' : '';
  res
    .status(error ? 401 : 200)
    .type('html')
    .set('Cache-Control', 'no-store')
    .send(template
      .replace('{{TITLE}}', message ? 'Error: ' : '')
      .replace('{{RETURN_URL}}', escapeHtml(returnUrl))
      .replace('{{ERROR}}', message ? `<p class="error" id="password-error"><span class="visually-hidden">Error:</span> ${message}</p>` : '')
      .replace('{{INPUT_ATTRS}}', message ? 'class="has-error" aria-describedby="password-error"' : ''));
};

export default function passwordGate(password) {
  const router = express.Router();

  // Keep the prototype out of search engines, password or not.
  router.use((req, res, next) => { res.set('X-Robots-Tag', 'noindex, nofollow'); next(); });

  if (!password) {
    console.warn('PASSWORD is not set, so the prototype is open without a password.');
    return router;
  }
  const expected = hash(password);

  router.get(FORM_PATH, (req, res) => renderPage(res, safeReturnUrl(req.query.returnUrl)));

  router.post(FORM_PATH, express.urlencoded({ extended: false }), (req, res) => {
    const returnUrl = safeReturnUrl(req.body.returnUrl);
    const entered = typeof req.body.password === 'string' ? req.body.password : '';
    if (!entered) return renderPage(res, returnUrl, 'empty');
    if (!sameText(hash(entered), expected)) return renderPage(res, returnUrl, 'wrong');
    res.cookie(COOKIE, expected, {
      maxAge: MAX_AGE,
      httpOnly: true,
      sameSite: 'lax',
      // Heroku ends HTTPS at its router, so the app itself sees plain HTTP.
      secure: req.secure || req.get('x-forwarded-proto') === 'https',
    });
    res.redirect(returnUrl);
  });

  router.use((req, res, next) => {
    if (OPEN_PATHS.has(req.path) || sameText(cookieFrom(req), expected)) return next();
    // Pages go to the password page and come back afterwards; anything else
    // (scripts, images, data) is simply refused.
    const isPage = !path.extname(req.path) || req.path.endsWith('.html');
    if (req.method === 'GET' && isPage && req.accepts('html')) {
      return res.redirect(`${FORM_PATH}?returnUrl=${encodeURIComponent(req.originalUrl)}`);
    }
    res.status(401).type('text').send('Enter the password to view this prototype.');
  });

  return router;
}
