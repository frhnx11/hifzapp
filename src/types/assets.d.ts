// Ambient declarations so static image imports (e.g. `import bg from '@/assets/…/x.jpg'`)
// type-check under `tsc`. Metro resolves and bundles the actual asset at build time.
declare module '*.jpg';
declare module '*.jpeg';
declare module '*.png';
