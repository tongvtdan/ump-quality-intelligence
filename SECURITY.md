# Security policy

## Reporting a vulnerability

Do not open a public issue for a security problem. Use GitHub's private vulnerability reporting on this repository (Security tab, "Report a vulnerability"). Dan Tong, the owner, will acknowledge the report.

Contact for reports not using GitHub: hello@dantino.vn (put "QIA security" in the subject).

There is no released software yet, so there is no supported-version table. One will be added with the first release.

## What matters most here

This tool handles engineering drawings, which are often confidential customer property. Reports that touch the following are highest priority:

- Any path where a drawing, measurement, or template leaves the device in local mode.
- Unsafe parsing of PDF, XLSX, or project files (malformed files causing code execution, prototype pollution, or denial of service).
- Authorization flaws in optional cloud sync or sharing, including row-level security gaps and public storage.
- Secrets, tokens, or project identifiers committed to the repository or its history.
- Incorrect inspection results that could pass a nonconforming part. Report these as security-relevant when they stem from a parsing or status-evaluation bypass.

## Handling and disclosure

We aim to acknowledge reports within a few days, share a fix plan, and credit reporters who want credit. Please allow time to fix before public disclosure. These targets are intentions of a small project, not guarantees.

## For contributors

- Never commit secrets, API keys, `.env` files, customer drawings, or customer templates.
- Keep cloud service keys server-side. The browser may hold only the public anon key.
- Keep dependency licenses and advisories reviewed ([hygiene](docs/open-source-hygiene.md#dependency-licenses)).
