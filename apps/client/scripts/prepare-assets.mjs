import { copyFile, mkdir } from 'node:fs/promises';
const destination = new URL('../public/art/', import.meta.url);
await mkdir(destination, { recursive: true });
// Copy only game art, never the full prototype (documents, temporary files, etc.).
for (const name of ['DOOR_red.png', 'DOOR_bleu.png', 'DOOR_green.png']) {
  await copyFile(new URL(`../../../DerriereLaPorte/assets/${name}`, import.meta.url), new URL(name, destination));
}
