# Rationale

## Options considered

- **Override `mysql2` (chosen):** one line per service, and the same fix VRMS uses.
- **Dependabot's Prisma 8 pull requests:** a major upgrade. `prisma generate` no longer exists there, so the build breaks, and it brought in a vulnerable `tar`.
- **Lower the audit level:** would hide later high severity problems too.
