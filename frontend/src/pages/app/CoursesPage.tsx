import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Compass, Edit3, FileUp, Network, Plus, Trash2, X } from 'lucide-react';
import { PageTransition, SkeletonBlock } from '@/components/ui/MotionPrimitives';
import { api } from '@/services/api';
import type { Course } from '@/types/api';

export function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [subject, setSubject] = useState('Computer Science');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const loadCourses = async () => {
    setLoading(true);
    try {
      const data = await api.listCourses();
      setCourses(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load courses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const resetForm = () => {
    setTitle('');
    setCode('');
    setSubject('Computer Science');
    setDescription('');
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) {
      setError('Course title must be at least 2 characters.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await api.updateCourse(editingId, { title, code, subject, description });
      } else {
        await api.createCourse({ title, code, subject, description });
      }
      resetForm();
      await loadCourses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save course.');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (course: Course) => {
    setEditingId(course.id);
    setTitle(course.title);
    setCode(course.code);
    setSubject(course.subject);
    setDescription(course.description);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteCourse(id);
      setCourses((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete course.');
    }
  };

  const handleLoadSample = async () => {
    setSaving(true);
    try {
      await api.loadSampleCourse();
      await loadCourses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load sample course.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="margin-line">
          <p className="eyebrow-s">Curriculum Setup</p>
          <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Course Management</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Organize your university subjects, upload lecture PDFs, and track topic mastery per course.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleLoadSample}
            disabled={saving}
            className="saas-btn"
          >
            <Compass className="h-3.5 w-3.5 text-[var(--brand-accent)]" />
            Load Sample Course
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="saas-btn primary"
          >
            <Plus className="h-4 w-4" />
            New Course
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-500/30 bg-[var(--status-attention-bg)] px-4 py-3 text-xs font-medium text-[var(--status-attention-text)]">
          {error}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="panel-card-ink p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-bold">
              {editingId ? 'Edit Course' : 'Create New Course'}
            </h2>
            <button
              type="button"
              onClick={resetForm}
              aria-label="Close course form"
              className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Course Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Operating Systems & Concurrency"
                className="mini-input"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Course Code
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="CS-301"
                className="mini-input"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Subject Area
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mini-input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Key chapters, exam scope, or textbook notes"
                className="mini-input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2.5">
            <button type="button" onClick={resetForm} className="saas-btn">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="saas-btn primary">
              {saving ? 'Saving...' : editingId ? 'Update Course' : 'Create Course'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonBlock className="h-44" />
          <SkeletonBlock className="h-44" />
        </div>
      ) : courses.length === 0 ? (
        <div className="panel-card border-dashed p-12 text-center space-y-3">
          <BookOpen className="mx-auto h-8 w-8 text-[var(--brand-primary)]" />
          <h2 className="font-heading text-lg font-bold">No courses yet</h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Create your first university course or load the sample Linear Algebra course to see Samajhai in action.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {courses.map((course, idx) => (
            <div
              key={course.id}
              className={`kpi-card ${idx % 2 === 0 ? 'k-indigo' : 'k-teal'} p-6 flex flex-col justify-between gap-5`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="editorial-badge bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
                      {course.code || course.subject}
                    </span>
                    {course.is_sample && (
                      <span className="editorial-badge bg-[var(--brand-accent-soft)] text-[var(--brand-accent-text)]">
                        Sample
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(course)}
                      aria-label={`Edit ${course.title}`}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(course.id)}
                      aria-label={`Delete ${course.title}`}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--status-attention-bg)] hover:text-[var(--status-attention-text)] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <h2 className="font-heading text-lg font-bold">{course.title}</h2>
                <p className="text-sm text-[var(--text-secondary)] line-clamp-2">
                  {course.description || `${course.subject} workspace ready for lecture materials.`}
                </p>
              </div>

              <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                <div className="flex items-center justify-between font-mono text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
                  <span>{course.document_count} PDF(s)</span>
                  <span>{course.topic_count} topics mapped</span>
                  <span>
                    {course.average_mastery !== null ? `${course.average_mastery}% mastery` : 'Unassessed'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to={`/app/uploads?courseId=${course.id}`}
                    className="saas-btn text-xs"
                  >
                    <FileUp className="h-3.5 w-3.5" />
                    Upload PDF
                  </Link>
                  <Link
                    to={`/app/topic-map?courseId=${course.id}`}
                    className="saas-btn text-xs"
                  >
                    <Network className="h-3.5 w-3.5" />
                    Topic Map
                  </Link>
                  <Link
                    to={`/app/assessments?courseId=${course.id}`}
                    className="saas-btn primary text-xs"
                  >
                    Assessments
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
