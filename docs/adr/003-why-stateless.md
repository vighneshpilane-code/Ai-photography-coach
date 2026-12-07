# ADR 003: Why Stateless Server Proxy & Client-Only IndexedDB

## Status

Accepted

## Context

Camera coaching touches personal environments and faces. Storing user photos or conversation logs server-side creates privacy risk and compliance overhead.

## Decision

Keep all Next.js `/api/*` routes 100% stateless in memory (`Cache-Control: no-store`, zero disk/DB writes, zero image logging), strip EXIF/GPS client-side via Canvas re-encoding before upload, and store user preferences (Consent + Style DNA) solely in browser IndexedDB.

## Consequences

- **Positive**: Zero server data liability, instant "Delete Everything" wipe, transparent "What is sent to AI?" payload inspector, and clean horizontal scaling on Cloud Run.
- **Negative**: Preferences do not sync across devices.
- **Mitigation**: Onboarding takes under 20 seconds, and no login wall blocks first-time users.
