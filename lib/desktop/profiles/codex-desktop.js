'use strict';

// Every undocumented contact point Agent Auto-Continue relies on in the ChatGPT
// desktop app (bundle com.openai.codex, the merged ChatGPT and Codex app), in
// one place. When an update changes one of them, the fix should be a data
// change here, followed by re-verifying and bumping `verifiedVersion`.
// Verified with the ChatGPT app 26.915.31945 and codex-cli 0.159 on 2026-10-01, and
// re-verified with 26.1120.50957 (bundled codex-cli 0.171.0-alpha.13.2) on 2026-11-29;
// docs/desktop-harnesses.md records how each value was found.
const { defineProfile } = require('./define');

module.exports = defineProfile({
  harness: 'codex-desktop',
  appLabel: 'ChatGPT (Codex)',
  bundleId: 'com.openai.codex',
  verifiedVersion: '26.1120.50957',
  verifiedOn: '2026-11-29',
  // Where the app is looked for when Launch Services cannot say; `~` is the user's home.
  appCandidates: ['/Applications/ChatGPT.app', '~/Applications/ChatGPT.app'],
  // Bundle names whose processes count as the desktop app when they hold a Codex thread lock.
  appBundleNames: ['ChatGPT.app', 'Codex.app'],
  // Files inside the app bundle, relative to it. Required files missing from a
  // found app mean the app changed (contact point `app_path`).
  bundledFiles: {
    // The codex binary bundled with the app, so the app-server protocol version matches.
    // From 26.1027 the app ships it as a package, Contents/Resources/codex-cli, whose
    // codex-package.json names the entry point (bin/codex, a launcher for
    // CodexCLI.app/Contents/MacOS/codex). Earlier versions put it at Contents/Resources/codex.
    codex: {
      paths: ['Contents/Resources/codex-cli/bin/codex', 'Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex', 'Contents/Resources/codex'],
      manifest: { path: 'Contents/Resources/codex-cli/codex-package.json', entry: 'entrypoint' },
      required: true,
      contactPoint: 'app_path'
    }
  },
  // The app's router opens a thread with this link; it is the only navigation used.
  deepLink: { schemes: ['codex'], template: 'codex://threads/{id}' },
  conversationId: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  // Every thread's content area has the URL app://-/index.html, so the open
  // thread is verified by the content area's title, which is the thread name.
  content: { by: 'title' },
  // The app ships no readable message catalogue, so only English labels are known.
  // The message box is named by its placeholder: `Do anything` for a new task; in an
  // existing thread, from 26.1027, `Work with ChatGPT` in the app's work mode (seen in
  // 26.1120.50957) or `Work with Codex` in its Codex mode; earlier `Ask for follow-up changes`.
  controls: {
    composer: { ids: [], english: ['Do anything', 'Work with ChatGPT', 'Work with Codex', 'Ask for follow-up changes'] },
    send: { ids: [], english: ['Send', 'Send message'] },
    stop: { ids: [], english: ['Stop'] }
  },
  // Not verified either way, so a missing send button next to an empty message box proves nothing.
  ui: { sendShownWhenEmpty: false },
  // Which app created a thread, from the app-server's `originator` and `source`
  // fields (codex-cli 0.159 values). Threads without an originator fall back to
  // `legacySources`. Owners are harness IDs; anything else is reported as `other`.
  // The app creates threads as `Codex Desktop` in its Codex mode and, from 26.1027, as
  // `codex_work_desktop` in its work mode; both open with the same deep link and controls.
  originators: {
    'codex-desktop': { exact: ['Codex Desktop', 'codex_work_desktop'], prefixes: [], legacySources: ['vscode'] },
    codex: { exact: ['codex_cli_rs', 'codex_exec'], prefixes: [], legacySources: ['cli', 'exec'] },
    t3: { exact: [], prefixes: ['t3code'], legacySources: [] }
  }
});
