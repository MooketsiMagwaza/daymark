// The desktop app opens on Today. Skip the home film and avoid nesting installers inside each other.
import { rmSync } from 'node:fs';

for (const folder of ['dist/assets/film', 'dist/downloads']) rmSync(folder, { recursive: true, force: true });
