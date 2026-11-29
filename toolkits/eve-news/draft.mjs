#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { generateNewsDraft } from './draft-model.mjs';
import { validatePacket } from './news-core.mjs';

const packetPath = process.argv[2];
if (!packetPath) {
  process.stderr.write('Usage: node toolkits/eve-news/draft.mjs <source-packet.json> [--bundle]\n');
  process.exit(2);
}

try {
  const packet = validatePacket(JSON.parse(await readFile(packetPath, 'utf8')));
  const draft = await generateNewsDraft(packet, process.env.EVE_NEWS_MODEL, {
    report: event => process.stderr.write(JSON.stringify(event) + '\n'),
  });
  process.stdout.write(`${JSON.stringify(process.argv.includes('--bundle') ? { packet, draft, modelLabel: draft.modelProfileIdAndHash } : draft, null, 2)}\n`);
} catch (error) {
  process.stderr.write(`Eve News draft failed: ${error.message}\n`);
  process.exitCode = 1;
}
