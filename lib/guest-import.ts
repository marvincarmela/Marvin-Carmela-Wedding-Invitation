import ExcelJS from 'exceljs';
import { decryptPin, encryptPin, generatePin, pinHash } from './security';

/**
 * Bulk guest import from an Excel sheet (NAME | PIN).
 * - Reuses the EXISTING guest + credential tables and the EXISTING PIN pipeline
 *   (generatePin -> pinHash / encryptPin), exactly like "Generate PIN & Create Guest".
 * - Never replaces a PIN that already exists: existing guests keep their PIN, which is
 *   decrypted (never the hash) so the exported sheet is complete.
 * - Per-guest rollback: if a PIN cannot be stored, the guest row is removed again.
 */
type Db = { from: (table: string) => any };
export type ImportFailure = { row: number; name: string; reason: string };
export type ImportSummary = {
  totalRead: number;
  imported: number;
  pinsGenerated: number;
  existingKept: number;
  duplicatesInFile: number;
  failed: number;
  failures: ImportFailure[];
};
export type ImportRow = { row: number; name: string; pin: string | null; status: 'imported' | 'existing' | 'duplicate-in-file' | 'failed' };

const MAX_NAME = 120;
const keyOf = (name: string) => name.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
const cellText = (v: ExcelJS.CellValue): string => {
  if (v == null) return '';
  if (typeof v === 'object') {
    const anyV = v as unknown as { richText?: { text: string }[]; text?: string; result?: unknown };
    if (anyV.richText) return anyV.richText.map(t => t.text).join('');
    if (typeof anyV.text === 'string') return anyV.text;
    if (anyV.result != null) return String(anyV.result);
    return '';
  }
  return String(v);
};

export async function importGuestsFromWorkbook(file: Buffer | ArrayBuffer, db: Db, adminId: string | null) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(file as ExcelJS.Buffer);
  const ws = wb.worksheets[0];
  if (!ws) throw new Error('The Excel file has no worksheet.');

  // locate NAME / PIN columns from the header row (fallback: A and B)
  let nameCol = 1, pinCol = 2;
  ws.getRow(1).eachCell((cell, col) => {
    const t = cellText(cell.value).trim().toUpperCase();
    if (t === 'NAME') nameCol = col;
    if (t === 'PIN') pinCol = col;
  });

  const entries: { row: number; name: string }[] = [];
  for (let r = 2; r <= ws.rowCount; r++) {
    const name = cellText(ws.getRow(r).getCell(nameCol).value).trim();
    if (name) entries.push({ row: r, name });
  }

  const { data: existing, error: existingError } = await db.from('guests').select('id,name');
  if (existingError) throw new Error('Could not read existing guests.');
  const byKey = new Map<string, string>();
  for (const g of (existing ?? []) as { id: string; name: string }[]) byKey.set(keyOf(g.name), g.id);

  const summary: ImportSummary = { totalRead: entries.length, imported: 0, pinsGenerated: 0, existingKept: 0, duplicatesInFile: 0, failed: 0, failures: [] };
  const rows: ImportRow[] = [];
  const seenInFile = new Map<string, { pin: string | null; guestId: string | null }>();
  const existingToReveal: { guestId: string; index: number }[] = [];

  for (const { row, name } of entries) {
    const key = keyOf(name);
    const seen = seenInFile.get(key);
    if (seen) { // same name twice in the sheet: do not create a second record
      summary.duplicatesInFile++;
      rows.push({ row, name, pin: seen.pin, status: 'duplicate-in-file' });
      continue;
    }
    if (name.length < 2 || name.length > MAX_NAME) {
      summary.failed++; summary.failures.push({ row, name, reason: `Name must be 2–${MAX_NAME} characters` });
      rows.push({ row, name, pin: null, status: 'failed' }); continue;
    }
    const existingId = byKey.get(key);
    if (existingId) { // already in the system: keep its PIN, never replace it
      summary.existingKept++;
      rows.push({ row, name, pin: null, status: 'existing' });
      existingToReveal.push({ guestId: existingId, index: rows.length - 1 });
      seenInFile.set(key, { pin: null, guestId: existingId });
      continue;
    }
    // --- create guest + PIN with the same logic as the admin "create guest" action ---
    let createdPin: string | null = null; let reason = 'Unable to create guest';
    const { data: guest, error } = await db.from('guests').insert({ name }).select('id').single();
    if (error || !guest) { summary.failed++; summary.failures.push({ row, name, reason }); rows.push({ row, name, pin: null, status: 'failed' }); continue; }
    for (let i = 0; i < 8; i++) {
      const pin = generatePin();
      const { error: pinError } = await db.from('guest_credentials').insert({ guest_id: guest.id, pin_digest: pinHash(pin), pin_encrypted: encryptPin(pin) });
      if (!pinError) { createdPin = pin; break; }
      if (pinError.code !== '23505') { reason = 'Unable to create PIN'; break; }
      reason = 'Could not allocate a unique PIN';
    }
    if (!createdPin) { // rollback this guest only
      await db.from('guests').delete().eq('id', guest.id);
      summary.failed++; summary.failures.push({ row, name, reason });
      rows.push({ row, name, pin: null, status: 'failed' }); continue;
    }
    summary.imported++; summary.pinsGenerated++;
    byKey.set(key, guest.id);
    seenInFile.set(key, { pin: createdPin, guestId: guest.id });
    rows.push({ row, name, pin: createdPin, status: 'imported' });
    if (adminId) await db.from('audit_logs').insert({ admin_id: adminId, action: 'create_guest', resource_id: guest.id });
  }

  // existing guests: reveal the stored PIN (decrypted) so the export has no blanks
  if (existingToReveal.length) {
    const { data: creds } = await db.from('guest_credentials').select('guest_id,pin_encrypted').in('guest_id', existingToReveal.map(e => e.guestId));
    const map = new Map<string, string>((creds ?? []).map((c: { guest_id: string; pin_encrypted: string }) => [c.guest_id, c.pin_encrypted]));
    for (const e of existingToReveal) {
      const enc = map.get(e.guestId);
      try { rows[e.index].pin = enc ? decryptPin(enc) : null; } catch { rows[e.index].pin = null; }
    }
  }
  // back-fill in-file duplicates that point at an existing guest
  for (const r of rows) if (r.status === 'duplicate-in-file' && r.pin == null) {
    const first = rows.find(x => keyOf(x.name) === keyOf(r.name) && x.status !== 'duplicate-in-file');
    r.pin = first?.pin ?? null;
  }
  if (adminId) await db.from('audit_logs').insert({ admin_id: adminId, action: 'bulk_import_guests', resource_id: `${summary.imported}/${summary.totalRead}` });

  // write PINs back into the ORIGINAL sheet (formatting preserved), as text
  for (const r of rows) {
    if (!r.pin) continue;
    const cell = ws.getRow(r.row).getCell(pinCol);
    cell.value = r.pin;
    cell.numFmt = '@';
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.font = { ...(cell.font ?? {}), name: cell.font?.name ?? 'Calibri', bold: true };
  }
  ws.getColumn(pinCol).width = Math.max(ws.getColumn(pinCol).width ?? 0, 16);
  const output = Buffer.from(await wb.xlsx.writeBuffer());
  return { buffer: output, summary, rows };
}
