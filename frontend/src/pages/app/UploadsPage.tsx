import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, FileText, FileUp, RefreshCw } from 'lucide-react';
import { PageTransition, SkeletonBlock } from '@/components/ui/MotionPrimitives';
import { api } from '@/services/api';
import type { Course, CourseDocument, DocumentPage } from '@/types/api';

export function UploadsPage() {
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [documents, setDocuments] = useState<CourseDocument[]>([]);
  const [selectedPages, setSelectedPages] = useState<DocumentPage[] | null>(null);
  const [inspectDocName, setInspectDocName] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const cs = await api.listCourses();
        setCourses(cs);
        const qp = Number(searchParams.get('courseId'));
        const initial = cs.find((c) => c.id === qp)?.id ?? cs[0]?.id ?? null;
        setSelectedCourseId(initial);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load courses.');
      } finally {
        setLoading(false);
      }
    })();
  }, [searchParams]);

  const loadDocs = async (cid: number) => {
    try {
      const docs = await api.listCourseDocuments(cid);
      setDocuments(docs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch documents.');
    }
  };

  useEffect(() => {
    if (selectedCourseId) {
      loadDocs(selectedCourseId);
      setSelectedPages(null);
    }
  }, [selectedCourseId]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedCourseId) return;
    setError('');
    setSuccessMsg('');
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF (.pdf) documents are supported.');
      return;
    }
    setUploading(true);
    try {
      const doc = await api.uploadDocument(selectedCourseId, file);
      setSuccessMsg(
        `Processed "${doc.original_filename}" (${doc.page_count} page(s)) and updated the course topic map.`
      );
      await loadDocs(selectedCourseId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleRetry = async (docId: number) => {
    setError('');
    try {
      await api.retryDocument(docId);
      if (selectedCourseId) await loadDocs(selectedCourseId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Retry failed.');
    }
  };

  const inspectPages = async (doc: CourseDocument) => {
    try {
      const pages = await api.getDocumentPages(doc.id);
      setSelectedPages(pages);
      setInspectDocName(doc.original_filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load extracted pages.');
    }
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Document Uploads</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Upload lecture slides or textbook PDFs. PyMuPDF extracts page-level text to ground topics and assessments.
          </p>
        </div>
        {courses.length > 0 && (
          <select
            aria-label="Select course"
            value={selectedCourseId ?? ''}
            onChange={(e) => setSelectedCourseId(Number(e.target.value))}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code ? `${c.code} — ${c.title}` : c.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-amber-500/30 bg-[var(--status-attention-bg)] px-4 py-3 text-xs font-medium text-[var(--status-attention-text)]">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="rounded-xl border border-[var(--status-strong-border)] bg-[var(--status-strong-bg)] px-4 py-3 text-xs font-medium text-[var(--status-strong-text)] flex items-center justify-between gap-3">
          <span>{successMsg}</span>
          <Link to={`/app/topic-map?courseId=${selectedCourseId}`} className="font-bold underline shrink-0">
            View Topic Map →
          </Link>
        </div>
      )}

      {loading ? (
        <SkeletonBlock className="h-48" />
      ) : !selectedCourseId ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center space-y-3">
          <p className="font-heading text-lg font-bold">Create a course before uploading materials</p>
          <Link
            to="/app/courses"
            className="inline-flex items-center rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-semibold text-white"
          >
            Go to Courses
          </Link>
        </div>
      ) : (
        <>
          <label className="block rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center transition-colors hover:border-[var(--brand-primary)] cursor-pointer">
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              disabled={uploading}
              className="sr-only"
            />
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
              <FileUp className="h-6 w-6" />
            </div>
            <p className="mt-3 font-heading text-base font-bold">
              {uploading ? 'Extracting text & mapping topics...' : 'Click to choose a PDF file'}
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Max 25 MB · Unencrypted PDFs with selectable text · Page numbers preserved automatically
            </p>
          </label>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-3">
              <h2 className="font-heading text-lg font-bold">Course Documents ({documents.length})</h2>
              {documents.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">No PDFs uploaded to this course yet.</p>
              ) : (
                documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <FileText className="h-4 w-4 text-[var(--brand-primary)] mt-1 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-heading text-sm font-bold truncate">
                            {doc.original_filename}
                          </p>
                          <p className="text-xs text-[var(--text-muted)] tabular-nums">
                            {doc.page_count} page(s) · {(doc.file_size_bytes / 1024).toFixed(1)} KB ·{' '}
                            <span className="capitalize">{doc.ai_mode.replace('_', ' ')}</span>
                          </p>
                        </div>
                      </div>
                      {doc.status === 'processed' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-strong-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--status-strong-text)]">
                          <CheckCircle2 className="h-3 w-3" />
                          Processed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-attention-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--status-attention-text)]">
                          <AlertCircle className="h-3 w-3" />
                          {doc.status}
                        </span>
                      )}
                    </div>
                    {doc.error_message && (
                      <p className="text-xs text-[var(--status-attention-text)]">{doc.error_message}</p>
                    )}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => inspectPages(doc)}
                        className="rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                      >
                        Inspect Extracted Pages
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRetry(doc.id)}
                        className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Reprocess
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <h2 className="font-heading text-lg font-bold">
                {selectedPages ? `Page Preview — ${inspectDocName}` : 'Page-Level Text Inspector'}
              </h2>
              {selectedPages ? (
                <div className="mt-4 max-h-96 overflow-y-auto space-y-3 pr-1">
                  {selectedPages.map((pg) => (
                    <div
                      key={pg.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
                    >
                      <p className="text-xs font-bold text-[var(--brand-primary)] mb-1">
                        Page {pg.page_number} · {pg.char_count} chars
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] whitespace-pre-line leading-relaxed">
                        {pg.text_content}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-[var(--text-muted)]">
                  Select &ldquo;Inspect Extracted Pages&rdquo; on any processed document to verify exact page-level extraction.
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </PageTransition>
  );
}
