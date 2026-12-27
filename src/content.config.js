import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { docsPages } from './docs-nav.js';

// The project's own Markdown, read where it is. The path is the id.
export const collections = { docs: defineCollection({ loader: glob({ base: '.', pattern: docsPages.map(page => page.file), generateId: ({ entry }) => entry }) }) };
