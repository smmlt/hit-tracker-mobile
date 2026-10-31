import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const legalDir = resolve(projectDir, '..', 'docs', 'legal');
const outputPath = resolve(projectDir, 'src', 'constants', 'legalDocuments.generated.json');
const documents = ['terms', 'privacy', 'health-disclaimer', 'deletion', 'subprocessors'];
const output = {};

for (const language of ['en', 'uk']) {
  output[language] = {};
  for (const document of documents) {
    output[language][document] = await readFile(resolve(legalDir, language, `${document}.md`), 'utf8');
  }
}

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');

