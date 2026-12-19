import dotenv from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Resolve the project-level .env the same way in dev, seed, and compiled modes.
const projectEnv = resolve(dirname(fileURLToPath(import.meta.url)), '../../.env');
dotenv.config({ path: projectEnv });
