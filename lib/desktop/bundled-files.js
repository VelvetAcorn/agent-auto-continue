'use strict';

// Finds a file a profile needs inside an app bundle. A profile lists every
// layout it supports (`paths`, newest first) and may name a manifest the app
// ships that points at the file, so an app that moves the file again under a
// manifest it keeps is still found. Only paths inside the app are accepted.
const fs = require('node:fs');
const path = require('node:path');

const insideApp = (relative) => typeof relative === 'string' && relative !== '' && !relative.startsWith('/') && !relative.split(/[\\/]/).includes('..');

// The file a manifest inside the app points at, or null when it is missing,
// unreadable or names something outside the app.
function fromManifest(appPath, manifest, readFile) {
  if (!manifest) return null;
  let data;
  try { data = JSON.parse(readFile(path.join(appPath, manifest.path), 'utf8')); } catch { return null; }
  const entry = data && typeof data === 'object' ? data[manifest.entry] : null;
  if (!insideApp(entry)) return null;
  return path.join(appPath, path.dirname(manifest.path), entry);
}

// The absolute path of the first existing candidate, or null.
function resolveBundledFile(appPath, spec, { exists = (file) => fs.existsSync(file), readFile = fs.readFileSync } = {}) {
  if (!appPath || !spec) return null;
  const listed = fromManifest(appPath, spec.manifest, readFile);
  if (listed && exists(listed)) return listed;
  for (const relative of spec.paths) {
    const file = path.join(appPath, relative);
    if (exists(file)) return file;
  }
  return null;
}

// "A", "A or B", "A, B or C", for messages naming every place looked in.
function describeBundledFile(spec) {
  const paths = spec.paths;
  return paths.length > 1 ? `${paths.slice(0, -1).join(', ')} or ${paths.at(-1)}` : paths[0];
}

module.exports = { describeBundledFile, insideApp, resolveBundledFile };
