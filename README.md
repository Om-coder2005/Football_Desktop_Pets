# Football Desktop Pets

An Electron-based desktop pet engine featuring football player pixel-art/animated characters that live on your desktop.

## Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- npm

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Prepare assets** (if needed)

   ```bash
   npm run prep-assets
   ```

3. **Run the app**

   ```bash
   npm start
   ```

## Building

To build a portable Windows executable:

```bash
npm run dist:win
```

## Project Structure

- `src/main/index.js` — Electron main process entry point
- `src/renderer/launcher/` — Character launcher UI
- `src/renderer/pet/` — Desktop pet renderer, animations, and styles
- `scripts/` — Asset preparation and anchor computation scripts

## License

MIT
