#!/usr/bin/env node
// Validates every pack in data/foods and regenerates data/foods/index.ts (the list the app bundles).
import { readPacks, validatePack, writeIndex } from './lib.mjs';

const problems = [];
const ids = new Map();
const barcodes = new Map();
let total = 0;
for (const { file, pack } of readPacks()) {
  problems.push(...validatePack(pack, file));
  for (const food of pack.foods ?? []) {
    total++;
    if (ids.has(food.id)) problems.push(`${file}: id ${food.id} also used in ${ids.get(food.id)}`);
    ids.set(food.id, file);
    if (food.barcode) {
      if (barcodes.has(food.barcode)) problems.push(`${file}: barcode ${food.barcode} also used in ${barcodes.get(food.barcode)}`);
      barcodes.set(food.barcode, file);
    }
  }
  console.log(`${file.padEnd(28)} ${String(pack.foods?.length ?? 0).padStart(5)} foods  region ${pack.region}`);
}
const files = writeIndex();
console.log(`${total} foods in ${files.length} packs → data/foods/index.ts`);
if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n` + problems.map((p) => `  - ${p}`).join('\n'));
  process.exit(1);
}
