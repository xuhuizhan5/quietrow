import { defineConfig } from 'vite';

// Relative assets let the same release run at a domain root or a GitHub Pages project path.
export default defineConfig({ base: './' });
