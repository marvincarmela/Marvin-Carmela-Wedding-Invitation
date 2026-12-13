import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/security';
import { serviceDb } from '@/lib/supabase';
import { isConfigured } from '@/lib/config';
import { importGuestsFromWorkbook } from '@/lib/guest-import';
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const MAX_BYTES = 2 * 1024 * 1024;
const FILE_NAME = 'Marvin-Carmela-Invitation-PIN-Generated.xlsx';

// Admin-only: upload the NAME | PIN workbook, import every guest through the existing PIN pipeline,
// and download the same workbook with the real generated PINs filled in.
export async function POST(req: NextRequest) {
  const admin = isConfigured() ? await requireAdmin() : null;
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let form: FormData;
  try { form = await req.formData(); } catch { return NextResponse.json({ error: 'Invalid upload' }, { status: 400 }); }
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'Choose an Excel (.xlsx) file.' }, { status: 400 });
  if (file.size === 0 || file.size > MAX_BYTES) return NextResponse.json({ error: 'The Excel file must be under 2 MB.' }, { status: 400 });
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.subarray(0, 2).toString('latin1') !== 'PK') return NextResponse.json({ error: 'That is not a valid .xlsx file.' }, { status: 400 });
  try {
    const { buffer, summary } = await importGuestsFromWorkbook(bytes, serviceDb(), admin.id);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${FILE_NAME}"`,
        'X-Import-Summary': encodeURIComponent(JSON.stringify(summary)),
        'Cache-Control': 'no-store',
      },
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Import failed' }, { status: 500 });
  }
}
