import { useMemo, useState } from 'react';
import {
  Archive,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CHAPTERS } from '../../data/questionBank';
import type {
  ChapterId,
  CustomQuestionInput,
  CustomSwitchboardEntry,
  Question,
  SubjectId,
  SwitchboardVisualKind,
} from '../../types/grit';
import {
  checkFormulaSyntax,
  exportCustomQuestionsCsv,
  parseAndValidateBulkQuestions,
  type BulkImportRowResult,
} from '../../utils/adminCommandLogic';
import { ChemText } from '../ChemText';

interface AdminContentStudioProps {
  allQuestions: Question[];
  customQuestions: Question[];
  customSwitchboard: CustomSwitchboardEntry[];
  savingQuestion: boolean;
  initialEditQuestionId?: string | null;
  onClearInitialEdit?: () => void;
  onSaveCustomQuestion: (input: CustomQuestionInput) => Promise<void>;
  onDeleteCustomQuestion: (id: string) => Promise<void>;
  onSaveSwitchboard: (
    entry: Omit<CustomSwitchboardEntry, 'id' | 'createdBy' | 'updatedAtMs'> & { id?: string }
  ) => Promise<void>;
  onDeleteSwitchboard: (id: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

const VALID_CH_SET = new Set<string>(CHAPTERS.map((c) => c.id));

const EMPTY_FORM: CustomQuestionInput = {
  id: '',
  ch: 'redox',
  box: 'Custom Drill',
  style: 'rapid',
  qType: 'mcq',
  q: '',
  opts: ['', '', '', ''],
  ans: 0,
  numericAns: null,
  numericTolerance: 0.05,
  exp: '',
  redPen: '',
  archived: false,
};

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminContentStudio({
  allQuestions,
  customQuestions,
  customSwitchboard,
  savingQuestion,
  initialEditQuestionId,
  onClearInitialEdit,
  onSaveCustomQuestion,
  onDeleteCustomQuestion,
  onSaveSwitchboard,
  onDeleteSwitchboard,
  onNotify,
}: AdminContentStudioProps) {
  const [subTab, setSubTab] = useState<'mcqs' | 'bulk' | 'switchboard'>('mcqs');
  const [form, setForm] = useState<CustomQuestionInput>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Bulk import state
  const [bulkRaw, setBulkRaw] = useState('');
  const [bulkPreview, setBulkPreview] = useState<BulkImportRowResult[]>([]);
  const [importing, setImporting] = useState(false);

  // Switchboard form state
  const [swEditId, setSwEditId] = useState<string | null>(null);
  const [swBranch, setSwBranch] = useState<SubjectId>('physical');
  const [swChapter, setSwChapter] = useState<ChapterId>('redox');
  const [swTitle, setSwTitle] = useState('');
  const [swFormula, setSwFormula] = useState('');
  const [swTrap, setSwTrap] = useState('');
  const [swKind, setSwKind] = useState<SwitchboardVisualKind>('reaction');
  const [swTags, setSwTags] = useState('');
  const [swActive, setSwActive] = useState(true);
  const [savingSw, setSavingSw] = useState(false);

  // Handle jump from Errata Queue
  useMemo(() => {
    if (!initialEditQuestionId) return;
    const found = customQuestions.find((q) => q.id === initialEditQuestionId);
    if (found) {
      setSubTab('mcqs');
      setEditingId(found.id);
      setForm({
        id: found.id,
        ch: found.ch,
        box: found.box,
        style: found.style,
        qType: found.qType === 'numeric' ? 'numeric' : 'mcq',
        q: found.q,
        opts: found.opts.length >= 4 ? found.opts.slice(0, 4) : ['', '', '', ''],
        ans: found.ans,
        numericAns: found.numericAns ?? null,
        numericTolerance: found.numericTolerance ?? 0.05,
        exp: found.exp,
        redPen: found.redPen,
        archived: Boolean(found.archived),
      });
    }
    onClearInitialEdit?.();
  }, [customQuestions, initialEditQuestionId, onClearInitialEdit]);

  const formulaWarning =
    checkFormulaSyntax(form.q) || checkFormulaSyntax(form.exp) || checkFormulaSyntax(form.redPen);

  const filteredCustom = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customQuestions.filter((item) => {
      if (!showArchived && item.archived) return false;
      if (!q) return true;
      return `${item.id} ${item.ch} ${item.box} ${item.q} ${item.redPen}`.toLowerCase().includes(q);
    });
  }, [customQuestions, search, showArchived]);

  const applyTemplate = (kind: 'single' | 'ar' | 'stmt' | 'num') => {
    if (kind === 'single') {
      setForm({ ...form, style: 'rapid', qType: 'mcq', opts: ['', '', '', ''] });
    } else if (kind === 'ar') {
      setForm({
        ...form,
        style: 'nta',
        qType: 'mcq',
        q: 'Assertion (A): ...\nReason (R): ...',
        opts: [
          'Both A and R are true and R is the correct explanation of A',
          'Both A and R are true but R is NOT the correct explanation of A',
          'A is true but R is false',
          'A is false but R is true',
        ],
        ans: 0,
      });
    } else if (kind === 'stmt') {
      setForm({
        ...form,
        style: 'nta',
        qType: 'mcq',
        q: 'Statement I: ...\nStatement II: ...',
        opts: [
          'Both Statement I and Statement II are true',
          'Both Statement I and Statement II are false',
          'Statement I is true but Statement II is false',
          'Statement I is false but Statement II is true',
        ],
        ans: 0,
      });
    } else {
      setForm({
        ...form,
        style: 'nta',
        qType: 'numeric',
        opts: [],
        numericAns: 0,
        numericTolerance: 0.05,
      });
    }
  };

  const handleSaveMcq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.q.trim().length < 5) {
      onNotify('Question stem must be at least 5 characters.');
      return;
    }
    if (form.qType === 'mcq' && form.opts.some((o) => !o.trim())) {
      onNotify('Please complete all 4 MCQ options (A–D).');
      return;
    }
    await onSaveCustomQuestion(form);
    setForm(EMPTY_FORM);
    setEditingId(null);
    onNotify(editingId ? `Updated ${form.id}` : 'Published new custom question');
  };

  const startEdit = (q: Question) => {
    setEditingId(q.id);
    setForm({
      id: q.id,
      ch: q.ch,
      box: q.box,
      style: q.style,
      qType: q.qType === 'numeric' ? 'numeric' : 'mcq',
      q: q.q,
      opts: q.opts.length >= 4 ? q.opts.slice(0, 4) : ['', '', '', ''],
      ans: q.ans,
      numericAns: q.numericAns ?? null,
      numericTolerance: q.numericTolerance ?? 0.05,
      exp: q.exp,
      redPen: q.redPen,
      archived: Boolean(q.archived),
    });
  };

  const cloneQuestion = (q: Question) => {
    setEditingId(null);
    setForm({
      id: `${q.ch.toUpperCase().slice(0, 3)}-C${Date.now().toString(36).slice(-3).toUpperCase()}`,
      ch: q.ch,
      box: q.box,
      style: q.style,
      qType: q.qType === 'numeric' ? 'numeric' : 'mcq',
      q: q.q,
      opts: q.opts.length >= 4 ? q.opts.slice(0, 4) : ['', '', '', ''],
      ans: q.ans,
      numericAns: q.numericAns ?? null,
      numericTolerance: q.numericTolerance ?? 0.05,
      exp: q.exp,
      redPen: q.redPen,
      archived: false,
    });
    onNotify(`Cloned ${q.id} — adjust stem & ID then save.`);
  };

  const handleToggleArchive = async (q: Question) => {
    await onSaveCustomQuestion({
      id: q.id,
      ch: q.ch,
      box: q.box,
      style: q.style,
      qType: q.qType === 'numeric' ? 'numeric' : 'mcq',
      q: q.q,
      opts: q.opts,
      ans: q.ans,
      numericAns: q.numericAns ?? null,
      numericTolerance: q.numericTolerance ?? 0.05,
      exp: q.exp,
      redPen: q.redPen,
      archived: !q.archived,
    });
    onNotify(!q.archived ? `Archived ${q.id} (hidden from students)` : `Restored ${q.id}`);
  };

  const handleParseBulk = () => {
    const results = parseAndValidateBulkQuestions(bulkRaw, VALID_CH_SET, allQuestions);
    setBulkPreview(results);
  };

  const handleCommitBulk = async () => {
    const valid = bulkPreview.filter((r) => r.status === 'valid' && r.input);
    if (valid.length === 0) return;
    setImporting(true);
    try {
      for (const row of valid) {
        if (row.input) await onSaveCustomQuestion(row.input);
      }
      onNotify(`Imported ${valid.length} validated questions.`);
      setBulkRaw('');
      setBulkPreview([]);
    } finally {
      setImporting(false);
    }
  };

  const handleSaveSw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!swTitle.trim()) {
      onNotify('Switchboard title is required.');
      return;
    }
    setSavingSw(true);
    try {
      await onSaveSwitchboard({
        id: swEditId || undefined,
        branch: swBranch,
        chapterId: swChapter,
        title: swTitle,
        formula: swFormula,
        trap: swTrap,
        visualKind: swKind,
        tags: swTags.split(',').map((t) => t.trim()).filter(Boolean),
        active: swActive,
      });
      setSwEditId(null);
      setSwTitle('');
      setSwFormula('');
      setSwTrap('');
      setSwTags('');
      setSwActive(true);
      onNotify('Saved custom switchboard card.');
    } finally {
      setSavingSw(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-3 dark:border-[#1c2633]">
        <div className="flex flex-wrap gap-1.5">
          {[
            ['mcqs', `Question Studio (${customQuestions.length})`],
            ['bulk', 'Bulk CSV / JSON Import'],
            ['switchboard', `Switchboard & Diagrams (${customSwitchboard.length})`],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id as typeof subTab)}
              className={`border px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors ${
                subTab === id
                  ? 'border-teal-600 bg-teal-600 text-white dark:border-[#2dd4bf] dark:bg-[#2dd4bf] dark:text-[#070a0f]'
                  : 'border-slate-300 text-slate-600 hover:border-teal-500 dark:border-[#1c2633] dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadFile(
                exportCustomQuestionsCsv(customQuestions),
                'grit_custom_questions.csv',
                'text/csv;charset=utf-8'
              )
            }
            className="inline-flex items-center gap-1.5 border border-slate-300 px-2.5 py-1.5 font-mono text-[11px] uppercase hover:border-teal-500 dark:border-[#1c2633]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> CSV Export
          </button>
          <button
            type="button"
            onClick={() =>
              downloadFile(
                JSON.stringify(customQuestions, null, 2),
                'grit_custom_questions.json',
                'application/json'
              )
            }
            className="inline-flex items-center gap-1.5 border border-slate-300 px-2.5 py-1.5 font-mono text-[11px] uppercase hover:border-teal-500 dark:border-[#1c2633]"
          >
            <FileJson className="h-3.5 w-3.5" /> JSON Export
          </button>
        </div>
      </div>

      {/* ===== TAB 1: QUESTION STUDIO ===== */}
      {subTab === 'mcqs' && (
        <div className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
            <form
              onSubmit={handleSaveMcq}
              className="border border-slate-300 bg-white p-5 space-y-4 dark:border-[#1c2633] dark:bg-[#0c1118]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-[#1c2633]">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-700 dark:text-[#2dd4bf]">
                    {editingId ? `Editing ${editingId}` : 'Create Custom Item'}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {[
                      ['single', 'Single MCQ'],
                      ['ar', 'Assertion-Reason'],
                      ['stmt', 'Statement I/II'],
                      ['num', 'Numerical'],
                    ].map(([k, lbl]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => applyTemplate(k as 'single' | 'ar' | 'stmt' | 'num')}
                        className="border border-slate-300 px-2 py-0.5 font-mono text-[10px] uppercase hover:border-teal-500 dark:border-[#1c2633]"
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setForm(EMPTY_FORM);
                    }}
                    className="inline-flex items-center gap-1 border border-slate-300 px-2.5 py-1 font-mono text-[10px] uppercase dark:border-[#1c2633]"
                  >
                    <X className="h-3 w-3" /> Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <label className="space-y-1">
                  <span className="font-mono text-[10px] uppercase text-slate-500">ID (Optional)</span>
                  <input
                    value={form.id}
                    disabled={Boolean(editingId)}
                    onChange={(e) => setForm({ ...form, id: e.target.value })}
                    placeholder="RDX-C01"
                    className="w-full border border-slate-300 bg-transparent px-2.5 py-1.5 font-mono text-xs disabled:opacity-50 dark:border-[#1c2633]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-mono text-[10px] uppercase text-slate-500">Chapter (23)</span>
                  <select
                    value={form.ch}
                    onChange={(e) => setForm({ ...form, ch: e.target.value as ChapterId })}
                    className="w-full border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
                  >
                    {CHAPTERS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.short}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-mono text-[10px] uppercase text-slate-500">Style</span>
                  <select
                    value={form.style}
                    onChange={(e) => setForm({ ...form, style: e.target.value as 'rapid' | 'nta' })}
                    className="w-full border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
                  >
                    <option value="rapid">Rapid Recall</option>
                    <option value="nta">NTA Trap</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-mono text-[10px] uppercase text-slate-500">Type</span>
                  <select
                    value={form.qType}
                    onChange={(e) =>
                      setForm({ ...form, qType: e.target.value as 'mcq' | 'numeric' })
                    }
                    className="w-full border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
                  >
                    <option value="mcq">MCQ (A–D)</option>
                    <option value="numeric">Numerical</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase text-slate-500">Mind-Map Box / Topic</span>
                <input
                  value={form.box}
                  onChange={(e) => setForm({ ...form, box: e.target.value })}
                  className="w-full border border-slate-300 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-teal-500 dark:border-[#1c2633]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase text-slate-500">
                  Question Stem (supports LaTeX $...$ and chemical formulas)
                </span>
                <textarea
                  rows={3}
                  value={form.q}
                  onChange={(e) => setForm({ ...form, q: e.target.value })}
                  placeholder="For KMnO₄ in neutral medium, calculate the equivalent weight..."
                  className="w-full border border-slate-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-teal-500 dark:border-[#1c2633]"
                />
              </label>

              {form.qType === 'numeric' ? (
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="font-mono text-[10px] uppercase text-slate-500">Exact Numeric Answer</span>
                    <input
                      type="number"
                      step="any"
                      value={form.numericAns ?? ''}
                      onChange={(e) =>
                        setForm({ ...form, numericAns: e.target.value === '' ? null : Number(e.target.value) })
                      }
                      className="w-full border border-slate-300 bg-transparent px-3 py-1.5 font-mono text-sm dark:border-[#1c2633]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-mono text-[10px] uppercase text-slate-500">Tolerance (±)</span>
                    <input
                      type="number"
                      step="any"
                      min={0}
                      max={100}
                      value={form.numericTolerance ?? 0.05}
                      onChange={(e) =>
                        setForm({ ...form, numericTolerance: Number(e.target.value) || 0 })
                      }
                      className="w-full border border-slate-300 bg-transparent px-3 py-1.5 font-mono text-sm dark:border-[#1c2633]"
                    />
                  </label>
                </div>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-2 border border-slate-300 px-2.5 py-1.5 dark:border-[#1c2633]">
                      <input
                        type="radio"
                        name="correct-opt"
                        checked={form.ans === i}
                        onChange={() => setForm({ ...form, ans: i })}
                        className="accent-teal-600"
                        aria-label={`Mark option ${['A', 'B', 'C', 'D'][i]} correct`}
                      />
                      <span className="font-mono text-xs font-bold">{['A', 'B', 'C', 'D'][i]}</span>
                      <input
                        value={form.opts[i] || ''}
                        onChange={(e) => {
                          const next = [...form.opts];
                          next[i] = e.target.value;
                          setForm({ ...form, opts: next });
                        }}
                        placeholder={`Option ${['A', 'B', 'C', 'D'][i]}`}
                        className="w-full bg-transparent text-xs outline-none"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="font-mono text-[10px] uppercase text-slate-500">Explanation</span>
                  <textarea
                    rows={2}
                    value={form.exp}
                    onChange={(e) => setForm({ ...form, exp: e.target.value })}
                    className="w-full border border-slate-300 bg-transparent px-3 py-1.5 text-xs outline-none focus:border-teal-500 dark:border-[#1c2633]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-mono text-[10px] uppercase text-slate-500">Red-Pen Trap (≤18 words)</span>
                  <textarea
                    rows={2}
                    value={form.redPen}
                    onChange={(e) => setForm({ ...form, redPen: e.target.value })}
                    className="w-full border border-slate-300 bg-transparent px-3 py-1.5 text-xs outline-none focus:border-teal-500 dark:border-[#1c2633]"
                  />
                </label>
              </div>

              {formulaWarning && (
                <div className="border border-amber-500/50 bg-amber-500/10 px-3 py-2 font-mono text-[11px] text-amber-700 dark:text-amber-300">
                  Formula sanity warning: {formulaWarning}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={Boolean(form.archived)}
                    onChange={(e) => setForm({ ...form, archived: e.target.checked })}
                    className="accent-teal-600"
                  />
                  Soft-archive (hide from student quizzes)
                </label>
                <button
                  type="submit"
                  disabled={savingQuestion}
                  className="inline-flex items-center gap-1.5 bg-teal-600 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-white disabled:opacity-50 dark:bg-[#2dd4bf] dark:text-[#070a0f]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {savingQuestion ? 'Saving…' : editingId ? 'Save Changes' : 'Publish Question'}
                </button>
              </div>
            </form>

            {/* Live Student Preview */}
            <aside className="border border-slate-300 bg-white p-5 dark:border-[#1c2633] dark:bg-[#0c1118]">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-700 dark:text-[#2dd4bf]">
                Live Student Card Preview
              </p>
              <div className="mt-4 border border-slate-200 p-4 dark:border-[#1c2633]">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase text-slate-500">
                  <span>{form.ch} · {form.box || 'Custom Drill'}</span>
                  <span>{form.style === 'nta' ? 'NTA Trap' : 'Rapid'}</span>
                </div>
                <div className="mt-3 text-sm font-medium leading-relaxed">
                  {form.q.trim() ? (
                    <ChemText text={form.q} />
                  ) : (
                    <span className="text-slate-400">Type a question stem to preview formatted chemistry notation live…</span>
                  )}
                </div>
                {form.qType === 'numeric' ? (
                  <div className="mt-4 border border-slate-300 px-3 py-2 font-mono text-xs dark:border-[#1c2633]">
                    Numeric Answer: <strong className="text-teal-600 dark:text-[#2dd4bf]">{form.numericAns ?? '—'}</strong> (±{form.numericTolerance ?? 0})
                  </div>
                ) : (
                  <div className="mt-4 space-y-2">
                    {[0, 1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className={`flex items-start gap-2 border px-3 py-2 text-xs ${
                          form.ans === i
                            ? 'border-emerald-500/70 bg-emerald-500/10 font-medium'
                            : 'border-slate-200 dark:border-[#1c2633]'
                        }`}
                      >
                        <span className="font-mono font-bold">{['A', 'B', 'C', 'D'][i]}.</span>
                        <span>{form.opts[i] ? <ChemText text={form.opts[i]} /> : '—'}</span>
                      </div>
                    ))}
                  </div>
                )}
                {form.redPen.trim() && (
                  <div className="mt-4 border-l-2 border-rose-500 pl-3 text-xs text-rose-700 dark:text-rose-300">
                    <span className="font-mono text-[10px] uppercase block">Red-Pen Trap</span>
                    <ChemText text={form.redPen} />
                  </div>
                )}
              </div>
            </aside>
          </div>

          {/* Existing Custom Questions Table */}
          <div className="border border-slate-300 bg-white dark:border-[#1c2633] dark:bg-[#0c1118]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-[#1c2633]">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search custom questions by ID, chapter, or stem…"
                className="w-full max-w-sm border border-slate-300 bg-transparent px-3 py-1.5 text-xs outline-none focus:border-teal-500 dark:border-[#1c2633]"
              />
              <label className="flex items-center gap-2 font-mono text-[11px] uppercase text-slate-500">
                <input
                  type="checkbox"
                  checked={showArchived}
                  onChange={(e) => setShowArchived(e.target.checked)}
                  className="accent-teal-600"
                />
                Show Archived
              </label>
            </div>
            {filteredCustom.length === 0 ? (
              <div className="px-4 py-10 text-center font-mono text-xs text-slate-500">
                No custom questions match this filter yet. Publish one above or use Bulk Import.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="border-b border-slate-200 font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:border-[#1c2633]">
                    <tr>
                      <th className="px-4 py-2.5">ID</th>
                      <th className="px-4 py-2.5">Chapter</th>
                      <th className="px-4 py-2.5">Stem</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-[#1c2633]">
                    {filteredCustom.map((cq) => (
                      <tr key={cq.id} className="hover:bg-slate-50 dark:hover:bg-[#111926]">
                        <td className="px-4 py-2.5 font-mono text-[11px] font-semibold">{cq.id}</td>
                        <td className="px-4 py-2.5 font-mono text-[11px] uppercase">{cq.ch}</td>
                        <td className="max-w-md truncate px-4 py-2.5">
                          <ChemText text={cq.q} />
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[10px] uppercase">
                          <span className={cq.archived ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}>
                            {cq.archived ? 'Archived' : 'Live'}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEdit(cq)}
                              className="border border-slate-300 p-1 hover:border-teal-500 dark:border-[#1c2633]"
                              title="Edit"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => cloneQuestion(cq)}
                              className="border border-slate-300 p-1 hover:border-teal-500 dark:border-[#1c2633]"
                              title="Clone"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleArchive(cq)}
                              className="border border-slate-300 p-1 hover:border-amber-500 dark:border-[#1c2633]"
                              title={cq.archived ? 'Restore' : 'Archive'}
                            >
                              {cq.archived ? <RotateCcw className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                            </button>
                            {confirmDeleteId === cq.id ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeleteCustomQuestion(cq.id);
                                  setConfirmDeleteId(null);
                                  onNotify(`Deleted ${cq.id}`);
                                }}
                                className="bg-rose-600 px-2 py-1 font-mono text-[10px] uppercase text-white"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(cq.id)}
                                className="border border-slate-300 p-1 text-rose-500 hover:border-rose-500 dark:border-[#1c2633]"
                                title="Delete"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== TAB 2: BULK CSV / JSON IMPORT ===== */}
      {subTab === 'bulk' && (
        <div className="space-y-4 border border-slate-300 bg-white p-5 dark:border-[#1c2633] dark:bg-[#0c1118]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-700 dark:text-[#2dd4bf]">
                Batch Authoring Engine
              </p>
              <h3 className="mt-1 text-base font-bold">
                Bulk CSV / JSON Import with Near-Duplicate Guard
              </h3>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 border border-slate-300 px-3 py-1.5 font-mono text-xs uppercase hover:border-teal-500 dark:border-[#1c2633]">
              <Upload className="h-3.5 w-3.5" /> Load .csv / .json File
              <input
                type="file"
                accept=".csv,.json,text/csv,application/json"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setBulkRaw(await file.text());
                }}
              />
            </label>
          </div>

          <p className="font-mono text-[11px] text-slate-500">
            CSV header: id,ch,box,style,qType,q,optA,optB,optC,optD,ans,exp,redPen
          </p>
          <textarea
            rows={8}
            value={bulkRaw}
            onChange={(e) => setBulkRaw(e.target.value)}
            placeholder='[{"id":"RDX-B01","ch":"redox","box":"n-factor","style":"rapid","qType":"mcq","q":"Find n-factor of K2Cr2O7 in acidic medium.","opts":["3","5","6","7"],"ans":"C","exp":"Cr(+6) -> Cr(+3) per 2 Cr = 6","redPen":"K2Cr2O7 acidic n-factor is 6."}]'
            className="w-full border border-slate-300 bg-transparent p-3 font-mono text-xs outline-none focus:border-teal-500 dark:border-[#1c2633]"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleParseBulk}
              className="border border-slate-900 bg-slate-900 px-4 py-2 font-mono text-xs uppercase text-white dark:border-white dark:bg-white dark:text-[#070a0f]"
            >
              Validate &amp; Preview Rows
            </button>
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  'id,ch,box,style,qType,q,optA,optB,optC,optD,ans,exp,redPen\nRDX-S01,redox,Titration,rapid,mcq,"Which indicator is self-indicating in redox titration?",KMnO4,Starch,Methyl orange,Phenolphthalein,A,"KMnO4 itself acts as self indicator.","No external indicator needed for KMnO4."',
                  'grit_import_template.csv',
                  'text/csv'
                )
              }
              className="inline-flex items-center gap-1.5 border border-slate-300 px-3 py-2 font-mono text-xs uppercase dark:border-[#1c2633]"
            >
              <Download className="h-3.5 w-3.5" /> CSV Template
            </button>
            {bulkPreview.some((r) => r.status === 'valid') && (
              <button
                type="button"
                disabled={importing}
                onClick={handleCommitBulk}
                className="bg-teal-600 px-4 py-2 font-mono text-xs font-semibold uppercase text-white disabled:opacity-50 dark:bg-[#2dd4bf] dark:text-[#070a0f]"
              >
                {importing
                  ? 'Importing…'
                  : `Commit ${bulkPreview.filter((r) => r.status === 'valid').length} Valid Rows`}
              </button>
            )}
          </div>

          {bulkPreview.length > 0 && (
            <div className="overflow-x-auto border border-slate-200 dark:border-[#1c2633]">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-slate-200 font-mono text-[10px] uppercase text-slate-500 dark:border-[#1c2633]">
                  <tr>
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">ID / Ch</th>
                    <th className="px-3 py-2">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-[#1c2633]">
                  {bulkPreview.map((r) => (
                    <tr key={r.rowNumber}>
                      <td className="px-3 py-2 font-mono tabular-nums">{r.rowNumber}</td>
                      <td className="px-3 py-2 font-mono text-[10px] uppercase font-bold">
                        <span
                          className={
                            r.status === 'valid'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : r.status === 'error'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }
                        >
                          {r.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px]">
                        {r.input ? `${r.input.id} · ${r.input.ch}` : '—'}
                      </td>
                      <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{r.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ===== TAB 3: CUSTOM SWITCHBOARD / DIAGRAMS ===== */}
      {subTab === 'switchboard' && (
        <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <form
            onSubmit={handleSaveSw}
            className="space-y-3 border border-slate-300 bg-white p-5 dark:border-[#1c2633] dark:bg-[#0c1118]"
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-700 dark:text-[#2dd4bf]">
              {swEditId ? 'Edit Switchboard Card' : 'New Switchboard / Exception Card'}
            </p>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={swBranch}
                onChange={(e) => setSwBranch(e.target.value as SubjectId)}
                className="border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
              >
                <option value="physical">Physical</option>
                <option value="inorganic">Inorganic</option>
                <option value="organic">Organic</option>
              </select>
              <select
                value={swChapter}
                onChange={(e) => setSwChapter(e.target.value as ChapterId)}
                className="border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
              >
                {CHAPTERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.short}
                  </option>
                ))}
              </select>
              <select
                value={swKind}
                onChange={(e) => setSwKind(e.target.value as SwitchboardVisualKind)}
                className="border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
              >
                <option value="reaction">Reaction</option>
                <option value="trend">Trend</option>
                <option value="curve">Curve</option>
                <option value="exception">Exception</option>
              </select>
            </div>
            <input
              value={swTitle}
              onChange={(e) => setSwTitle(e.target.value)}
              placeholder="Title (e.g., Double Titration Methyl Orange)"
              className="w-full border border-slate-300 bg-transparent px-3 py-1.5 text-sm dark:border-[#1c2633]"
            />
            <input
              value={swFormula}
              onChange={(e) => setSwFormula(e.target.value)}
              placeholder="Formula / Reagent / Key expression"
              className="w-full border border-slate-300 bg-transparent px-3 py-1.5 font-mono text-xs dark:border-[#1c2633]"
            />
            <textarea
              rows={2}
              value={swTrap}
              onChange={(e) => setSwTrap(e.target.value)}
              placeholder="Exam trap / exception rule"
              className="w-full border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]"
            />
            <input
              value={swTags}
              onChange={(e) => setSwTags(e.target.value)}
              placeholder="Tags (comma-separated, max 10)"
              className="w-full border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]"
            />
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={swActive}
                  onChange={(e) => setSwActive(e.target.checked)}
                  className="accent-teal-600"
                />
                Visible to students
              </label>
              <button
                type="submit"
                disabled={savingSw}
                className="bg-teal-600 px-4 py-1.5 font-mono text-xs font-semibold uppercase text-white dark:bg-[#2dd4bf] dark:text-[#070a0f]"
              >
                {savingSw ? 'Saving…' : swEditId ? 'Update' : 'Add Entry'}
              </button>
            </div>
          </form>

          <div className="border border-slate-300 bg-white divide-y divide-slate-200 dark:border-[#1c2633] dark:bg-[#0c1118] dark:divide-[#1c2633]">
            {customSwitchboard.length === 0 ? (
              <div className="p-8 text-center font-mono text-xs text-slate-500">
                No custom switchboard entries yet.
              </div>
            ) : (
              customSwitchboard.map((entry) => (
                <div key={entry.id} className="flex items-start justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase text-slate-500">
                      <span className="text-teal-700 dark:text-[#2dd4bf]">{entry.branch}</span>
                      <span>{entry.chapterId}</span>
                      <span>{entry.visualKind}</span>
                      {!entry.active && <span className="text-amber-500">Hidden</span>}
                    </div>
                    <div className="mt-1 text-sm font-semibold">{entry.title}</div>
                    {entry.formula && (
                      <div className="mt-0.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                        <ChemText text={entry.formula} />
                      </div>
                    )}
                    {entry.trap && (
                      <div className="mt-1 text-xs text-rose-600 dark:text-rose-300">
                        Trap: <ChemText text={entry.trap} />
                      </div>
                    )}
                    {entry.tags.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {entry.tags.map((t) => (
                          <span
                            key={t}
                            className="border border-slate-300 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-[#1c2633]"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSwEditId(entry.id);
                        setSwBranch(entry.branch);
                        setSwChapter(entry.chapterId);
                        setSwTitle(entry.title);
                        setSwFormula(entry.formula);
                        setSwTrap(entry.trap);
                        setSwKind(entry.visualKind);
                        setSwTags(entry.tags.join(', '));
                        setSwActive(entry.active);
                      }}
                      className="border border-slate-300 p-1 hover:border-teal-500 dark:border-[#1c2633]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSwitchboard(entry.id)}
                      className="border border-slate-300 p-1 text-rose-500 hover:border-rose-500 dark:border-[#1c2633]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
