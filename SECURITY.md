# Security Policy

## Scope

This repository hosts **Short Study** (`https://fartiyal821.github.io/`), a React/Vite static web platform backed by Google Cloud Firestore and Firebase Authentication (Google Sign-In).

## Security Controls

- All administrative mutations are enforced server-side in `firestore.rules` (strict identity checks, `email_verified` verification, document ID hardening, schema allowlists, and HTTPS URL validation).
- Unpublished drafts and scheduled articles are blocked from public Firestore `get` and `list` access.
- Public news articles use structured React block rendering with zero raw HTML or arbitrary third-party `<iframe>` injection.

## Reporting a Vulnerability

If you discover a security issue (such as an access-control flaw, XSS vector, or unintended data exposure):

- Please report it privately by emailing **gauravfartiyal751@gmail.com** with a clear reproduction description.
- Do not publicly disclose exploitable details until a fix has been deployed.
- You can expect an acknowledgment within 72 hours and updates as the issue is investigated and resolved.
