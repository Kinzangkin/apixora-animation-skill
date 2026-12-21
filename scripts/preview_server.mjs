#!/usr/bin/env node
// Live Director Preview using the SAME engine as the MP4 render. Usage: npm run preview -- projects/demo-city
import { startServer } from './lib.mjs';

const project = (process.argv[2] || 'projects/demo-city').replace(/\/+$/, '');
const { port } = await startServer(Number(process.env.PORT || 4173));
console.log(`Preview running at: http://127.0.0.1:${port}/src/engine/player.html?project=${project}`);
