# Yandex Games build

This branch contains a standalone HTML5 client for Yandex Games. It is separate from the full
server-backed simulator, so the Yandex archive does not require the Node.js application server,
PostgreSQL, Steam authentication, or the Prisma runtime.

## Build locally

Requirements: Node.js 24 and npm.

```sh
npm ci
npm run build:yandex
cd dist-yandex
zip -qr ../cs2-skin-simulator-yandex.zip .
```

The ZIP must contain `index.html` at its root. Upload
`cs2-skin-simulator-yandex.zip` as the game archive in the Yandex Games developer console.

## Included in this first HTML5 build

- CS2 economy catalog powered by `@ianlucas/cs2-lib`.
- Case catalog with search and add-to-inventory.
- Local inventory with simulated case openings.
- Browser local-storage persistence.
- Yandex Games SDK initialization, loading-ready and gameplay pause/resume hooks.
- Cloud inventory persistence through the Yandex player API when available.
- Fullscreen ad hook, available from the sidebar.

## Important

This is the first standalone playable slice, not a feature-complete port of every server feature in
the original simulator. The original full application remains in place. Validate the archive in
Yandex Games' testing mode before publishing; cloud permissions and ad availability depend on the
game's platform configuration.
