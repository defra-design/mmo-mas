// Production server for the MAS prototype.
// Serves the built static app from dist/ behind a password page (see
// server/passwordGate.js). The password is the Heroku config var PASSWORD.

import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import passwordGate from './server/passwordGate.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, 'dist');
// Frozen iteration snapshots live in snapshots/<iteration-N>/ (committed to the
// repo, built by `npm run freeze`). Mounting the folder at '/' serves each one at
// its own /iteration-N/ prefix. See docs/iteration-snapshots.md.
const snapshotsDir = path.join(__dirname, 'snapshots');
const port = process.env.PORT || 3000;

const app = express();

// Everything below, including the frozen iterations, needs the password.
app.use(passwordGate(process.env.PASSWORD));

// A frozen iteration's own front page (/iteration-N/) is the landing page as
// it was then, which hides the later iterations. Its "Back to prototype index"
// links (design explorations and design overviews) point there, so send it to
// the live landing page instead. Must run before the static snapshot files.
app.get(/^\/iteration-\d+\/?$/, (req, res) => res.redirect('/'));

// Serve the current app and the frozen snapshots as static files.
app.use(express.static(distDir));
app.use(express.static(snapshotsDir));

// SPA fallback so client-side routes resolve on refresh / deep link. Requests
// under /iteration-N/ belong to that snapshot's own SPA; everything else is the
// current app.
app.get('*', (req, res) => {
  const match = req.path.match(/^\/(iteration-\d+)(\/|$)/);
  if (match) {
    return res.sendFile(path.join(snapshotsDir, match[1], 'index.html'));
  }
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(port, () => console.log(`MAS prototype listening on port ${port}`));
