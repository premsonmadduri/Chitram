import React, { useState, useEffect } from 'react';
import { ArrowLeft, Bug, CheckCircle2, AlertCircle, Loader2, Send, Clock } from 'lucide-react';
import { submitBugReport, BugCategory, SubmittedBugSummary } from '../services/bugReportService';

interface BugReportScreenProps {
  onBackHome: () => void;
}

const CATEGORIES: Array<{ id: BugCategory; label: string }> = [
  { id: 'playback', label: 'Playback Error' },
  { id: 'download', label: 'Download Issue' },
  { id: 'link', label: 'Broken Link' },
  { id: 'ui', label: 'UI / Search Bug' },
  { id: 'other', label: 'Other' },
];

const LOCAL_HISTORY_KEY = 'chitram_bug_reports';

export const BugReportScreen: React.FC<BugReportScreenProps> = ({ onBackHome }) => {
  const [category, setCategory] = useState<BugCategory>('playback');
  const [movieTitle, setMovieTitle] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const [recentReports, setRecentReports] = useState<SubmittedBugSummary[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_HISTORY_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(recentReports.slice(0, 10)));
    } catch {
      // ignore storage errors
    }
  }, [recentReports]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess(false);

    if (title.trim().length < 3) {
      setSubmitError('Please enter a short issue title (at least 3 characters).');
      return;
    }
    if (description.trim().length < 5) {
      setSubmitError('Please describe the issue (at least 5 characters).');
      return;
    }

    setIsSubmitting(true);
    try {
      const saved = await submitBugReport({
        category,
        movieTitle,
        title,
        description,
      });
      setRecentReports((prev) => [saved, ...prev].slice(0, 10));
      setSubmitSuccess(true);
      setMovieTitle('');
      setTitle('');
      setDescription('');
      setCategory('playback');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not submit report. Please try again.';
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getCategoryLabel = (id: BugCategory) =>
    CATEGORIES.find((c) => c.id === id)?.label || 'Other';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 animate-in fade-in duration-200">
      {/* Back Button */}
      <div className="mb-6">
        <button
          type="button"
          onClick={onBackHome}
          aria-label="Back to Home"
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neutral-900/75 hover:bg-neutral-800 text-neutral-300 hover:text-white text-xs font-medium transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </button>
      </div>

      {/* Header */}
      <div className="mb-6 sm:mb-8">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-9 h-9 rounded-lg bg-neutral-900 flex items-center justify-center text-white">
            <Bug className="w-4 h-4" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Report a Bug
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
          Experiencing a video loading error, download issue, or broken link? Send us the details below so we can fix it.
        </p>
      </div>

      {/* Status Notices */}
      {submitSuccess && (
        <div className="mb-5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-2.5 text-emerald-300">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <div className="text-xs leading-relaxed">
            <p className="font-bold text-emerald-200">Report submitted successfully</p>
            <p className="text-emerald-300/80 mt-0.5">Thanks for helping improve Chitram. Your report has been saved.</p>
          </div>
        </div>
      )}

      {submitError && (
        <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-2.5 text-red-300">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <p className="text-xs leading-relaxed">{submitError}</p>
        </div>
      )}

      {/* Bug Report Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-neutral-950/90 border border-neutral-900 p-4 sm:p-6 space-y-5"
      >
        {/* Category Picker */}
        <div>
          <label className="block text-xs font-semibold text-neutral-300 mb-2">
            Issue Category
          </label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((item) => {
              const active = category === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCategory(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-black font-bold'
                      : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Movie Title */}
        <div>
          <label htmlFor="bug-movie-title" className="block text-xs font-semibold text-neutral-300 mb-1.5">
            Movie Title <span className="text-neutral-500 font-normal">(optional)</span>
          </label>
          <input
            id="bug-movie-title"
            type="text"
            maxLength={150}
            value={movieTitle}
            onChange={(e) => setMovieTitle(e.target.value)}
            placeholder="e.g. Movie name if issue is on a specific video"
            className="w-full px-3.5 py-2.5 rounded-lg bg-neutral-900/80 text-sm text-white placeholder-neutral-500 focus:outline-none focus:bg-neutral-900 transition-colors"
          />
        </div>

        {/* Issue Summary */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="bug-title" className="block text-xs font-semibold text-neutral-300">
              Issue Summary <span className="text-red-400">*</span>
            </label>
            <span className="text-[10px] text-neutral-500">{title.length}/120</span>
          </div>
          <input
            id="bug-title"
            type="text"
            maxLength={120}
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Short summary (e.g. Video not loading on iPhone Safari)"
            className="w-full px-3.5 py-2.5 rounded-lg bg-neutral-900/80 text-sm text-white placeholder-neutral-500 focus:outline-none focus:bg-neutral-900 transition-colors"
          />
        </div>

        {/* Detailed Description */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="bug-description" className="block text-xs font-semibold text-neutral-300">
              Description <span className="text-red-400">*</span>
            </label>
            <span className="text-[10px] text-neutral-500">{description.length}/1500</span>
          </div>
          <textarea
            id="bug-description"
            rows={4}
            maxLength={1500}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Tell us what happened, which device/browser you used, and any error message shown..."
            className="w-full px-3.5 py-2.5 rounded-lg bg-neutral-900/80 text-sm text-white placeholder-neutral-500 focus:outline-none focus:bg-neutral-900 transition-colors resize-y min-h-[110px]"
          />
        </div>

        <div className="flex items-center justify-end pt-1">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-white text-black hover:bg-neutral-200 disabled:opacity-60 disabled:cursor-wait text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Submitting...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Submit Report</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Recently Submitted from this browser */}
      {recentReports.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-neutral-400" />
            <span>Your Recent Reports</span>
          </h2>
          <div className="space-y-2.5">
            {recentReports.map((report) => (
              <div
                key={report.id}
                className="rounded-xl bg-neutral-950/80 border border-neutral-900 p-3.5 flex flex-col gap-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white truncate">{report.title}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-neutral-900 text-neutral-300 font-medium shrink-0">
                    {getCategoryLabel(report.category)}
                  </span>
                </div>
                {report.movieTitle && (
                  <p className="text-[11px] text-neutral-400">Movie: {report.movieTitle}</p>
                )}
                <p className="text-xs text-neutral-400 leading-relaxed line-clamp-2">{report.description}</p>
                <p className="text-[10px] text-neutral-600 mt-0.5">
                  {new Date(report.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
