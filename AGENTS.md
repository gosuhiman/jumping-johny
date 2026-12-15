# Repository Guidelines

## Working With the Designer

Jumping Johny is the young designer’s third game, after Ballroller and Blockwars. He’s used Claude Code and is new to Codex. He directs the game by voice. Let him choose the characters, rules, look, and feel. Handle technical details yourself.

- He speaks Polish. Reply to him only in short, friendly Polish sentences. Follow the parent’s language when speaking with them.
- Expect dictation mistakes and clipped phrases. Infer likely intent and mention any guess he might want to change. Ask one simple question only when the ambiguity matters.
- Make one visible, playable change at a time. For a big idea, build a small working version first. Explain what changed and how to try it in one to three sentences. For example, “Teraz możesz skoczyć dwa razy! Naciśnij spację jeszcze raz w powietrzu.”
- Treat stray movement keys like `wwwassd` as accidental input. Leave files alone and remind him to click the game window.

## Game and Architecture

Build **Jumping Johny** as an original, client-only Three.js 3D browser platformer inspired by Sackboy and Astro Bot. Keep it child-friendly and welcome wild ideas. Preserve the designer’s intent through playful presentation. Use only Polish for menus, dialogue, narration, instructions, and all other player-facing content.

Follow `../ballroller/` as a starting point. Use Vite, JavaScript modules in `src/`, two-space indentation, and descriptive camelCase names. Keep assets local and paths relative. Avoid backends, accounts, personal data collection, and external API calls.

## Development and Playtesting

Install only project-local npm packages. No global installs or other third-party tools. Set up Vite and commit the lockfile.

- `npm ci` installs locked dependencies.
- `npm run dev` starts the local preview. Reuse an existing server.
- `npm run build -- --base=./` checks the production build for subdirectory hosting.

After gameplay changes, build and try the affected mechanic in a browser. Check the camera, jumps, platform edges, and respawning as relevant. Say which checks ran and what remains unverified.

## Repository and Publishing

`origin` is `git@github.com:gosuhiman/jumping-johny.git`. Keep family details out of files and commits.

Keep changes inside this project. After verifying each substantial change, commit it locally with a short, imperative subject. Never push or publish unless the parent explicitly requests it.

The separate `../jurek.win/` repository publishes the games. See its README for catalog, cover, and workflow setup.
