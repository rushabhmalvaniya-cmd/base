import { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { Download, FileSpreadsheet } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { importCohortStudents } from '@/services/apis/cohortService';

const CHUNK = 15; // rows per request

const HEADERS = ['Name', 'Email', 'Enrollment No', 'Program', 'Semester', 'Division', 'Roll No', 'Phone', 'Password'];

// header text in the sheet -> field (case, spaces and dots are ignored)
const ALIASES = {
  name: 'name', fullname: 'name', studentname: 'name',
  email: 'email', emailid: 'email', emailaddress: 'email',
  enrollmentno: 'enrollmentNo', enrollmentnumber: 'enrollmentNo', enrolmentno: 'enrollmentNo', enrollment: 'enrollmentNo',
  program: 'program', programme: 'program', course: 'program',
  semester: 'semester', sem: 'semester',
  division: 'division', div: 'division',
  rollno: 'rollNumber', rollnumber: 'rollNumber', roll: 'rollNumber',
  phone: 'phone', phoneno: 'phone', mobile: 'phone', mobileno: 'phone',
  password: 'password',
};
const keyOf = (h) => String(h).toLowerCase().replace(/[^a-z]/g, '');

async function readSheet(file) {
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false, blankrows: true });
  const rows = [];
  raw.forEach((r, i) => {
    const row = { row: i + 2 }; // Excel row number (row 1 = headers)
    for (const [h, v] of Object.entries(r)) {
      const field = ALIASES[keyOf(h)];
      if (field) row[field] = String(v ?? '').trim();
    }
    if (row.name || row.email) rows.push(row); // skip blank lines
  });
  return rows;
}

function downloadTemplate() {
  const example = ['Aarav Patel', 'aarav.patel@demo.com', 'MCA2026001', 'MCA', '4', 'A', '01', '9825010000', ''];
  const ws = XLSX.utils.aoa_to_sheet([HEADERS, example]);
  ws['!cols'] = [22, 32, 16, 10, 10, 10, 9, 14, 16].map((wch) => ({ wch }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Students');
  XLSX.writeFile(wb, 'student-import-template.xlsx');
}

const STATUS_LABEL = { created: 'Created', added: 'Added', updated: 'Updated', error: 'Failed' };

export default function ImportStudentsDialog({ open, onOpenChange, cohort, onDone }) {
  const inputRef = useRef(null);
  const [fileName, setFileName] = useState('');
  const [rows, setRows] = useState([]);
  const [readError, setReadError] = useState('');
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState(null);

  const reset = () => {
    setFileName('');
    setRows([]);
    setReadError('');
    setProgress(0);
    setResults(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const close = (next) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const pick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    reset();
    setFileName(file.name);
    try {
      const parsed = await readSheet(file);
      if (!parsed.length) setReadError('No students found. Check that row 1 has the column headers.');
      setRows(parsed);
    } catch {
      setReadError('Could not read this file. Use an .xlsx file made from the template.');
    }
  };

  const missing = (r) => !r.name || !r.email;
  const invalidCount = rows.filter(missing).length;

  // async -> the button shows spinner / tick by itself
  const run = async () => {
    setResults(null);
    setProgress(0);
    const all = [];
    for (let i = 0; i < rows.length; i += CHUNK) {
      const slice = rows.slice(i, i + CHUNK);
      try {
        const { data } = await importCohortStudents(cohort.id, slice);
        all.push(...data.results);
      } catch (err) {
        const message = err.response?.data?.message || 'Request failed';
        all.push(...slice.map((r) => ({ row: r.row, email: r.email, status: 'error', message })));
      }
      setProgress(Math.min(i + CHUNK, rows.length));
    }
    setResults(all);
    onDone?.();
  };

  const count = (s) => (results ?? []).filter((r) => r.status === s).length;
  const failed = (results ?? []).filter((r) => r.status === 'error');

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Import students from Excel</DialogTitle>
          <DialogDescription>
            Adds students to <span className="font-medium text-foreground">{cohort?.name}</span>. New students get an
            account; existing ones (same email) are just added.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={downloadTemplate}>
            <Download data-icon="inline-start" />
            Download template
          </Button>
          <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
            <FileSpreadsheet data-icon="inline-start" />
            {fileName ? 'Choose another file' : 'Choose Excel file'}
          </Button>
          <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={pick} />
          {fileName && <span className="truncate text-sm text-muted-foreground">{fileName}</span>}
        </div>

        {readError && <p className="text-sm text-destructive">{readError}</p>}

        {rows.length > 0 && !results && (
          <>
            <p className="text-sm text-muted-foreground">
              {rows.length} students found
              {invalidCount > 0 && <span className="text-destructive"> · {invalidCount} missing name or email</span>}
            </p>
            <ScrollArea className="h-64 rounded-lg border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-muted text-left text-xs text-muted-foreground">
                  <tr>
                    {['Row', 'Name', 'Email', 'Enrollment', 'Sem', 'Div', 'Roll'].map((h) => (
                      <th key={h} className="px-3 py-2 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.row} className="border-b last:border-0">
                      <td className="px-3 py-1.5 text-muted-foreground">{r.row}</td>
                      <td className={`px-3 py-1.5 ${r.name ? '' : 'text-destructive'}`}>{r.name || 'missing'}</td>
                      <td className={`px-3 py-1.5 ${r.email ? '' : 'text-destructive'}`}>{r.email || 'missing'}</td>
                      <td className="px-3 py-1.5">{r.enrollmentNo || '—'}</td>
                      <td className="px-3 py-1.5">{r.semester || cohort?.semester || '—'}</td>
                      <td className="px-3 py-1.5">{r.division || '—'}</td>
                      <td className="px-3 py-1.5">{r.rollNumber || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollArea>
          </>
        )}

        {results && (
          <div className="space-y-3">
            <p className="text-sm">
              <span className="font-medium">{count('created')}</span> created ·{' '}
              <span className="font-medium">{count('added')}</span> added ·{' '}
              <span className="font-medium">{count('updated')}</span> updated ·{' '}
              <span className={failed.length ? 'font-medium text-destructive' : 'font-medium'}>{failed.length}</span> failed
            </p>
            {failed.length > 0 && (
              <ScrollArea className="h-48 rounded-lg border">
                <ul className="divide-y text-sm">
                  {failed.map((f, i) => (
                    <li key={i} className="flex gap-3 px-3 py-2">
                      <span className="w-14 shrink-0 text-muted-foreground">Row {f.row}</span>
                      <span className="min-w-0 flex-1 truncate">{f.email || '—'}</span>
                      <span className="text-destructive">{f.message}</span>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            )}
          </div>
        )}

        <DialogFooter>
          {rows.length > 0 && !results && progress > 0 && (
            <span className="mr-auto self-center text-sm text-muted-foreground">
              {progress} / {rows.length}
            </span>
          )}
          <Button variant="outline" onClick={() => close(false)}>
            {results ? 'Close' : 'Cancel'}
          </Button>
          {!results && (
            <Button onClick={run} disabled={!rows.length || invalidCount === rows.length} loadingText="Importing…">
              Import {rows.length ? `${rows.length - invalidCount} students` : ''}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}