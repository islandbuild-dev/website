# Island Build website

Use the [README](README.md#where-to-make-changes) to find the file that owns a change.

- Both locale routes render the same landing feature. Update the shared markup in the feature and the translations in `src/lib/content/`.
- TanStack generates `src/routeTree.gen.ts` from `src/routes/`.
- Run `bun run verify` to type-check, build, and test the static output.
