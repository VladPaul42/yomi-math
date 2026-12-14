# Yomi Math

Yomi Math is a desktop app for practicing mental arithmetic.

![Main menu](docs/main-menu.png)

![Zen mode, with the solution and an alternative method](docs/zen-mode.png)

## Functionality

- Addition, subtraction, multiplication, and division, with custom ranges.
- Difficulty presets from Shikome through Amaterasu, or Custom ranges.
- Defaults: addition and subtraction from 2 to 100, multiplication from 2–12 × 2–100, 120 seconds, all four operations on.
- Timed mode: a countdown, then as many problems as you can answer. Durations are 30, 60, 120, 300, and 600 seconds.
- Zen mode: no clock. Stop whenever you want. Show solution writes out one way to solve the current problem, and an alternative method can be opened under it.
- Focus on weaknesses: every 50 problems, the 10 that took the longest are repeated. Those repeats do not count toward the score.

## How to run

Install [Node.js](https://nodejs.org/) and [Rust](https://www.rust-lang.org/tools/install). On Windows, install the [Tauri prerequisites](https://tauri.app/start/prerequisites/) (WebView2 and a C toolchain).

This repo pins Rust to `stable-x86_64-pc-windows-gnu` in `rust-toolchain.toml`, which matches the Windows GNU build used here.

```bash
npm install
npm run tauri dev
```

Build a Windows installer with:

```bash
npm run tauri build
```

The installer is written to `src-tauri/target/release/bundle/nsis/`.

Check the step-by-step hints with:

```bash
node ui/steps.test.js
```

## Credits

This app is inspired by Zetamac.
