// The desktop app opens on Overview and never shows the product home, so its film stays out of the installers.
import { rmSync } from 'node:fs';

rmSync('dist/assets/film', { recursive: true, force: true });
