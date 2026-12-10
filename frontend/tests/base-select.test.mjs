import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

const srcDir = new URL('../src/', import.meta.url);
const baseSelectPath = new URL('../src/app/components/ui/BaseSelect.tsx', import.meta.url);
const selectWrapperPath = new URL('../src/app/components/ui/Select.tsx', import.meta.url);

async function listSourceFiles(dirUrl) {
  const entries = await readdir(dirUrl, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const childUrl = new URL(`${entry.name}${entry.isDirectory() ? '/' : ''}`, dirUrl);
    if (entry.isDirectory()) {
      results.push(...(await listSourceFiles(childUrl)));
    } else if (/\.(tsx?|jsx?)$/.test(entry.name)) {
      results.push(childUrl);
    }
  }
  return results;
}

test('BaseSelect implements unified rounded pill trigger, portal menu, search filtering, and keyboard controls', async () => {
  const source = await readFile(baseSelectPath, 'utf8');

  assert.match(source, /export const BaseSelect = forwardRef/);
  assert.match(source, /modelValue\?: string \| number \| null/);
  assert.match(source, /searchable\?: boolean/);
  assert.match(source, /createPortal\(/);
  assert.match(source, /rounded-full border/);
  assert.match(source, /ring-teal-600/);
  assert.match(source, /rounded-2xl border border-slate-200 bg-white/);
  assert.match(source, /shadow-lg/);
  assert.match(source, /z-50/);
  assert.match(source, /rounded-xl px-3\.5 py-2/);
  assert.match(source, /bg-teal-50 text-teal-900/);
  assert.match(source, /<Check\b/);
  assert.match(source, /'ArrowDown'/);
  assert.match(source, /'ArrowUp'/);
  assert.match(source, /'Escape'/);
  assert.match(source, /'Enter'/);
  assert.match(source, /shouldFlipUp/);
  assert.match(source, /mousedown/);
});

test('Select.tsx wraps BaseSelect while preserving Select exports', async () => {
  const source = await readFile(selectWrapperPath, 'utf8');
  assert.match(source, /from '\.\/BaseSelect'/);
  assert.match(source, /<BaseSelect /);
  assert.match(source, /export type SelectOption/);
  assert.match(source, /export type SelectProps/);
});

test('zero native HTML <select> elements remain in frontend/src', async () => {
  const files = await listSourceFiles(srcDir);
  const matches = [];

  for (const fileUrl of files) {
    const content = await readFile(fileUrl, 'utf8');
    if (/<select\b/.test(content)) {
      matches.push(path.basename(fileUrl.pathname));
    }
  }

  assert.deepEqual(matches, []);
});

test('refactored pages and modals use BaseSelect or unified rounded-2xl dropdown menus', async () => {
  const baseSelectPages = [
    '../src/app/components/Incidents/IncidentListPage.tsx',
    '../src/app/pages/Patients.tsx',
    '../src/app/pages/Inventory.tsx',
    '../src/app/pages/Notifications.tsx',
    '../src/app/pages/Users.tsx',
    '../src/app/pages/PEPSchedule.tsx',
    '../src/app/pages/PublicClinics.tsx',
    '../src/app/pages/PublicHeatmap.tsx',
    '../src/app/pages/MobileGISMap.tsx',
  ];

  for (const relPath of baseSelectPages) {
    const content = await readFile(new URL(relPath, import.meta.url), 'utf8');
    assert.match(content, /BaseSelect/, `${relPath} should use BaseSelect`);
  }

  const patientRecordForm = await readFile(new URL('../src/app/pages/PatientRecordForm.tsx', import.meta.url), 'utf8');
  assert.match(patientRecordForm, /rounded-2xl border border-slate-200 bg-white p-1\.5 shadow-lg/);
  assert.match(patientRecordForm, /rounded-xl px-3\.5 py-2/);

  const incidentReport = await readFile(new URL('../src/app/pages/IncidentReport.tsx', import.meta.url), 'utf8');
  assert.match(incidentReport, /searchable/);

  const requestApproval = await readFile(new URL('../src/app/pages/RequestAccountApproval.tsx', import.meta.url), 'utf8');
  assert.match(requestApproval, /rounded-full border/);
  assert.match(requestApproval, /rounded-2xl border border-slate-200 bg-white p-1\.5 shadow-lg/);
});
