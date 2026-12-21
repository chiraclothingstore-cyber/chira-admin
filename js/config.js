// Single place to point CHIRA Website & Admin to the Node.js API server.
// Leave empty ('') when served from the same origin as the Node.js server (local dev).
// When deployed separately on Cloud Run, set this to your chira-server URL (no trailing slash):
//   window.CHIRA_API_URL = 'https://chira-server-xxxxx-el.a.run.app';
window.CHIRA_API_URL = window.CHIRA_API_URL || '';
