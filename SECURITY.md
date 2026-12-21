# Security

## Reporting a problem

Please **don't open a public issue** for security problems. Report them privately instead:
go to this repository's **Security** tab → **Report a vulnerability**. Only the maintainers can see
the report.

Helpful things to include: what you found, how to reproduce it, which version (shown in the tray
menu), and which OS.

## What counts

For example:
- the app sending data anywhere other than the places listed in [PRIVACY.md](PRIVACY.md);
- the League client's local password (from its lockfile) leaking into logs, files, or the renderer;
- a way for a web page or champion data to run code in the app;
- the downloads on the website not matching the published SHA-256.

## How the app limits risk

- Requests to League go only to `127.0.0.1`, read-only, with Riot's root certificate pinned.
- The renderer has no Node.js access (context isolation, sandbox, and a strict Content Security
  Policy). The builds link is chosen by the main process, never by the renderer.
- No API keys or secrets exist in the app or this repository. See [COMPLIANCE.md](COMPLIANCE.md).
