import { useState, useRef, useMemo, useEffect } from 'react';
import {
  X,
  Plus,
  FileText,
  Pin,
  Trash2,
  CheckCircle2,
  Paperclip,
  Download,
  Search,
  Send,
  AlertCircle,
  FileSpreadsheet,
  FileCode,
  Image as ImageIcon,
  Check,
  MessageCircle,
  ArrowLeft,
  NotebookPen,
  RefreshCw,
} from 'lucide-react';
import { useNotes } from '../../context/NotesContext';
import { useAuth } from '../../context/AuthContext';
import { formatBytes } from '../../utils/fileUtils';
import apiClient from '../../utils/apiClient';
import { triggerBlobDownload } from '../../utils/downloadUtils';

const CATEGORIES = [
  'All',
  'Bordereau & Ingest',
  'Treaty Validation',
  'Cedant Partners',
  'Reconciliation Audit',
  'General',
];

function formatPriorityLabel(priority) {
  if (priority === 'Tinggi' || priority === 'High') return 'High';
  if (priority === 'Rendah' || priority === 'Low') return 'Low';
  return 'Normal';
}

function getInitials(name = '') {
  const clean = String(name || 'Operator').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function formatRelativeTime(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diffSec < 45) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h`;
    if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d`;
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

function formatFullTimestamp(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return '';
  }
}

function resolveAttachmentHref(att) {
  if (!att) return '#';
  if (att.dataUrl) return att.dataUrl;
  if (!att.url) return '#';
  if (att.url.startsWith('http://') || att.url.startsWith('https://') || att.url.startsWith('data:')) {
    return att.url;
  }
  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
  const serverOrigin = baseUrl.replace(/\/api\/v1\/?$/, '');
  return `${serverOrigin}${att.url.startsWith('/') ? '' : '/'}${att.url}`;
}

async function handleDownloadAttachment(e, att) {
  if (!att || att.dataUrl || String(att.url || '').startsWith('data:')) {
    return;
  }
  e.preventDefault();
  try {
    const reqUrl = String(att.url || '').replace(/^\/?api\/v1/, '') || resolveAttachmentHref(att);
    const res = await apiClient.get(reqUrl, { responseType: 'blob' });
    triggerBlobDownload(res.data, att.name || 'attachment');
  } catch (err) {
    console.warn('[-] Gagal mengunduh lampiran catatan:', err);
  }
}

export default function NotesModal({ isOpen, onClose }) {
  const {
    notes,
    addNote,
    deleteNote,
    togglePin,
    toggleResolve,
    addComment,
    deleteComment,
    fetchNotes,
    loading: isSyncing,
  } = useNotes();
  const { user } = useAuth();

  // Sinkronkan catatan dari database setiap kali modal catatan dibuka
  useEffect(() => {
    if (isOpen) {
      fetchNotes();
    }
  }, [isOpen, fetchNotes]);

  const [activeTab, setActiveTab] = useState('list'); // 'list' | 'create'
  const [selectedNoteId, setSelectedNoteId] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [hideResolved, setHideResolved] = useState(false);

  // New Note Composer State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Bordereau & Ingest');
  const [priority, setPriority] = useState('Normal');
  const [content, setContent] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [attachmentError, setAttachmentError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successToast, setSuccessToast] = useState('');

  // Comment Composer State (for Note Detail & Inline Quick Comment)
  const [replyText, setReplyText] = useState('');
  const [isReplying, setIsReplying] = useState(false);
  const [inlineCommentNoteId, setInlineCommentNoteId] = useState(null);
  const [inlineCommentText, setInlineCommentText] = useState('');

  const fileInputRef = useRef(null);
  const replyInputRef = useRef(null);

  const currentUserName =
    user?.full_name || user?.username || user?.email?.split('@')[0] || 'Treaty Operator';
  const currentUserRole = String(user?.role_code || user?.role || 'OPERATOR').toUpperCase();

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) || null,
    [notes, selectedNoteId]
  );

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAttachmentError('');
    if (file.size > 15 * 1024 * 1024) {
      setAttachmentError('Maximum file size is 15 MB.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setAttachment({
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        dataUrl: reader.result,
        rawFile: file,
      });
    };
    reader.onerror = () => {
      setAttachmentError('Failed to read attachment file.');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAttachment = () => {
    setAttachment(null);
    setAttachmentError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const canSubmitNote = Boolean(title.trim() || content.trim() || attachment);

  const handleSubmitNote = async (e) => {
    e.preventDefault();
    if (!canSubmitNote || isSubmitting) return;

    const cleanTitle =
      title.trim() ||
      content.trim().split('\n')[0]?.slice(0, 65) ||
      (attachment ? `Attachment: ${attachment.name}` : 'Team Note');
    const cleanContent =
      content.trim() ||
      (attachment ? `Uploaded attachment: ${attachment.name}` : cleanTitle);

    setIsSubmitting(true);
    try {
      await addNote({
        title: cleanTitle,
        category,
        priority,
        content: cleanContent,
        authorName: currentUserName,
        authorRole: currentUserRole,
        attachment,
      });

      setTitle('');
      setContent('');
      setAttachment(null);
      setAttachmentError('');
      setPriority('Normal');
      if (fileInputRef.current) fileInputRef.current.value = '';

      setActiveTab('list');
      setSelectedNoteId(null);
      setSuccessToast('Note saved');
      setTimeout(() => setSuccessToast(''), 2500);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitReply = async (e) => {
    e.preventDefault();
    if (!selectedNote || !replyText.trim() || isReplying) return;

    setIsReplying(true);
    try {
      await addComment(selectedNote.id, replyText.trim());
      setReplyText('');
    } finally {
      setIsReplying(false);
    }
  };

  const handleSubmitInlineComment = async (e, noteId) => {
    e.preventDefault();
    e.stopPropagation();
    if (!noteId || !inlineCommentText.trim() || isReplying) return;

    setIsReplying(true);
    try {
      await addComment(noteId, inlineCommentText.trim());
      setInlineCommentText('');
      setInlineCommentNoteId(null);
    } finally {
      setIsReplying(false);
    }
  };

  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      if (hideResolved && n.isResolved) return false;
      if (selectedCategory !== 'All' && n.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = n.title?.toLowerCase().includes(q);
        const matchContent = n.content?.toLowerCase().includes(q);
        const matchAuthor = n.authorName?.toLowerCase().includes(q);
        const matchCat = n.category?.toLowerCase().includes(q);
        const matchComments = (n.comments || []).some(
          (c) =>
            c.content?.toLowerCase().includes(q) ||
            c.authorName?.toLowerCase().includes(q)
        );
        return matchTitle || matchContent || matchAuthor || matchCat || matchComments;
      }
      return true;
    });
  }, [notes, hideResolved, selectedCategory, searchQuery]);

  const sortedNotes = useMemo(() => {
    return [...filteredNotes].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [filteredNotes]);

  const getAttachmentIcon = (name = '') => {
    const ext = name.split('.').pop()?.toLowerCase();
    if (['xlsx', 'xls', 'csv'].includes(ext)) {
      return <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--color-valid)] shrink-0" />;
    }
    if (['png', 'jpg', 'jpeg', 'svg', 'webp'].includes(ext)) {
      return <ImageIcon className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0" />;
    }
    if (['json', 'sql', 'py', 'js'].includes(ext)) {
      return <FileCode className="w-3.5 h-3.5 text-[var(--color-warning)] shrink-0" />;
    }
    return <FileText className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0" />;
  };

  const canDeleteNote = (note) => {
    if (!user || !note) return false;
    const currentUid = user.id || user.uid;
    const currentUsername = String(user.username || '').toLowerCase().trim();
    const currentFullName = String(user.full_name || '').toLowerCase().trim();
    const role = String(user.role || user.role_code || '').toUpperCase();

    if (role === 'ADMIN') return true;
    if (note.user_id && currentUid && Number(note.user_id) === Number(currentUid)) return true;

    const noteAuthor = String(note.author_name || note.authorName || note.author || '')
      .toLowerCase()
      .trim();
    if (noteAuthor && (noteAuthor === currentUsername || noteAuthor === currentFullName)) {
      return true;
    }
    return false;
  };

  const canDeleteComment = (comment) => {
    if (!user || !comment) return false;
    const role = String(user.role || user.role_code || '').toUpperCase();
    if (role === 'ADMIN') return true;
    const currentUsername = String(user.username || '').toLowerCase().trim();
    const currentFullName = String(user.full_name || '').toLowerCase().trim();
    const cAuthor = String(comment.authorName || '').toLowerCase().trim();
    return cAuthor === currentUsername || cAuthor === currentFullName;
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      aria-hidden={!isOpen}
      className={`fixed sm:absolute right-3 sm:right-0 top-[62px] sm:top-[calc(100%+10px)] w-[calc(100vw-1.5rem)] sm:w-[420px] z-50 origin-top-right transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] font-sans ${
        isOpen
          ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 scale-95 -translate-y-1.5 pointer-events-none'
      }`}
      role="dialog"
      aria-modal="false"
      aria-labelledby="notes-modal-title"
    >
      {/* Top-Right Pointer Caret Anchored Directly Under the Note Icon */}
      <div
        className="hidden sm:block absolute -top-1.5 right-3 w-3 h-3 rotate-45 bg-[var(--color-surface)] border-l border-t border-[var(--color-line)] z-20"
        aria-hidden="true"
      />

      {/* Dropdown Surface Container */}
      <div className="relative z-10 max-h-[min(580px,calc(100dvh-82px))] bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-surface)] shadow-[var(--shadow-overlay)] flex flex-col overflow-hidden">
        {/* ================================================================= */}
        {/* PROPORTIONAL HEADER BAR (Matches MainLayout Header Rhythm)         */}
        {/* ================================================================= */}
        <div className="h-12 px-3.5 border-b border-[var(--color-line)] bg-[var(--color-surface)] flex items-center justify-between gap-2 shrink-0">
          {selectedNote ? (
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setSelectedNoteId(null)}
                className="inline-flex items-center gap-1 px-2 py-1 -ml-1 rounded-[var(--radius-control)] text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Team Note</span>
              </button>
              <span className="text-[var(--color-line-strong)]">/</span>
              <span className="text-xs font-semibold text-[var(--color-ink)] truncate">
                Note Detail &amp; Comments
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <NotebookPen className="w-4 h-4 text-[var(--color-brand)] shrink-0" />
              <h2
                id="notes-modal-title"
                className="text-[13px] font-semibold text-[var(--color-ink)] tracking-tight truncate"
              >
                Team Note
              </h2>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)]">
                {notes.length}
              </span>
              {successToast && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-valid)]">
                  <Check className="w-3 h-3" />
                  {successToast}
                </span>
              )}
            </div>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            {!selectedNote && (
              <>
                <button
                  type="button"
                  onClick={() => fetchNotes()}
                  disabled={isSyncing}
                  title="Sync with server"
                  aria-label="Sync notes with server"
                  className="w-7 h-7 flex items-center justify-center rounded-[7px] border border-[var(--color-line)] bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-[var(--color-brand)]' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (activeTab !== 'list') {
                      setActiveTab('list');
                      setSearchOpen(true);
                    } else {
                      setSearchOpen((prev) => !prev);
                    }
                  }}
                  title="Search notes"
                  aria-label="Search notes"
                  className={`w-7 h-7 flex items-center justify-center rounded-[7px] border transition-colors cursor-pointer shrink-0 ${
                    activeTab === 'list' && (searchOpen || searchQuery)
                      ? 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] border-[var(--color-brand-line)]'
                      : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] border-[var(--color-line)]'
                  }`}
                >
                  <Search className="w-3.5 h-3.5" />
                </button>

                <div className="h-7 p-[2px] rounded-[7px] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] inline-flex items-center gap-[2px] shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('list')}
                    className={`h-full px-2.5 rounded-[5px] text-[11px] font-semibold inline-flex items-center justify-center transition-all cursor-pointer leading-none ${
                      activeTab === 'list'
                        ? 'bg-[var(--color-brand)] text-white shadow-2xs'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    All Notes
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('create')}
                    className={`h-full px-2.5 rounded-[5px] text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-all cursor-pointer leading-none ${
                      activeTab === 'create'
                        ? 'bg-[var(--color-brand)] text-white shadow-2xs'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    <Plus className="w-3 h-3" />
                    <span>New Note</span>
                  </button>
                </div>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Team Note"
              className="w-7 h-7 flex items-center justify-center text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] rounded-[7px] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* ================================================================= */}
        {/* VIEW 1: ALL NOTES FEED VIEW                                        */}
        {/* ================================================================= */}
        {!selectedNote && activeTab === 'list' && (
          <>
            {/* Quick Compose Trigger Bar */}
            <div className="px-3.5 py-2.5 border-b border-[var(--color-line)] bg-[var(--color-surface-sunken)]/25 flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('create')}
                className="flex-1 flex items-center gap-2.5 text-left group cursor-pointer"
              >
                <div className="w-7 h-7 rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)] flex items-center justify-center font-bold text-[10.5px] shrink-0">
                  {getInitials(currentUserName)}
                </div>
                <span className="flex-1 h-7 px-3 rounded-full bg-[var(--color-surface)] border border-[var(--color-line)] group-hover:border-[var(--color-brand)] text-[11.5px] text-[var(--color-ink-muted)] flex items-center transition-colors truncate">
                  Write a team note or upload attachment...
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('create')}
                title="Upload attachment with note"
                className="w-7 h-7 rounded-full bg-[var(--color-surface)] border border-[var(--color-line)] hover:border-[var(--color-brand)] text-[var(--color-ink-muted)] hover:text-[var(--color-brand)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <Paperclip className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Collapsible Search & Filter Bar */}
            {searchOpen && (
              <div className="px-3.5 py-2 border-b border-[var(--color-line)] bg-[var(--color-surface-sunken)]/50 flex items-center gap-2 shrink-0">
                <div className="relative flex-1 min-w-0">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--color-ink-muted)]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search user, note, or comment..."
                    className="w-full h-7 pl-7 pr-2 rounded-[var(--radius-control)] bg-[var(--color-surface)] border border-[var(--color-line)] text-xs text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] focus:outline-none focus:border-[var(--color-brand)]"
                  />
                </div>
                <label className="flex items-center gap-1.5 text-[11px] text-[var(--color-ink-muted)] cursor-pointer select-none shrink-0">
                  <input
                    type="checkbox"
                    checked={hideResolved}
                    onChange={(e) => setHideResolved(e.target.checked)}
                    className="rounded border-[var(--color-line)] text-[var(--color-brand)] focus:ring-[var(--color-brand)] cursor-pointer"
                  />
                  <span>Open only</span>
                </label>
              </div>
            )}

            {/* Category Filter Strip */}
            <div className="px-3.5 py-2 border-b border-[var(--color-line)] bg-[var(--color-surface-sunken)]/30 flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`h-6 px-2.5 rounded-[5px] text-[10.5px] font-semibold inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 border leading-none ${
                    selectedCategory === cat
                      ? 'bg-[var(--color-brand)] text-white border-[var(--color-brand)] shadow-2xs'
                      : 'bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] border-[var(--color-line)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Notes Feed Stream */}
            <div className="flex-1 overflow-y-auto divide-y divide-[var(--color-line)]/80 sidebar-scroll">
              {sortedNotes.length === 0 ? (
                <div className="py-12 px-6 text-center space-y-2">
                  <div className="w-9 h-9 rounded-full bg-[var(--color-surface-sunken)] border border-[var(--color-line)] flex items-center justify-center mx-auto text-[var(--color-ink-muted)]">
                    <NotebookPen className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-semibold text-[var(--color-ink)]">
                    No notes found
                  </p>
                  <p className="text-[11px] text-[var(--color-ink-muted)]">
                    Share an operational note or attach supporting bordereau files for your team.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('create')}
                    className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-brand)] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create New Note</span>
                  </button>
                </div>
              ) : (
                sortedNotes.map((note) => {
                  const priorityLabel = formatPriorityLabel(note.priority);
                  const isHigh = priorityLabel === 'High';
                  const commentsList = note.comments || [];
                  const latestComment =
                    commentsList.length > 0 ? commentsList[commentsList.length - 1] : null;
                  const isInlineCommenting = inlineCommentNoteId === note.id;

                  return (
                    <article
                      key={note.id}
                      onClick={() => setSelectedNoteId(note.id)}
                      className={`px-3.5 py-3 transition-colors cursor-pointer hover:bg-[var(--color-surface-sunken)]/50 ${
                        note.isPinned ? 'bg-[var(--color-brand-soft)]/15' : ''
                      } ${note.isResolved ? 'opacity-75' : ''}`}
                    >
                      <div className="flex items-start gap-2.5">
                        {/* Left Avatar + Connector Line */}
                        <div className="flex flex-col items-center shrink-0">
                          <div className="w-8 h-8 rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)] flex items-center justify-center font-bold text-xs">
                            {getInitials(note.authorName)}
                          </div>
                          {commentsList.length > 0 && (
                            <div className="w-[1.5px] flex-1 min-h-[24px] bg-[var(--color-line-strong)]/60 my-1 rounded-full" />
                          )}
                        </div>

                        {/* Right Note Content */}
                        <div className="flex-1 min-w-0">
                          {/* User Header Row */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-xs font-semibold text-[var(--color-ink)] truncate">
                                {note.authorName}
                              </span>
                              <span className="font-mono text-[9.5px] px-1.5 py-0.2 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[var(--color-ink-muted)] font-semibold shrink-0">
                                {note.authorRole || 'OPERATOR'}
                              </span>
                              <span className="text-[var(--color-ink-faint)] text-[10px]">•</span>
                              <span className="text-[10.5px] text-[var(--color-ink-muted)] font-mono shrink-0">
                                {formatRelativeTime(note.createdAt)}
                              </span>
                            </div>

                            {note.isPinned && (
                              <Pin className="w-3 h-3 text-[var(--color-warning)] fill-current shrink-0" />
                            )}
                          </div>

                          {/* Note Title & Detail Body */}
                          <h3
                            className={`text-xs font-semibold text-[var(--color-ink)] mt-1 leading-snug ${
                              note.isResolved ? 'line-through opacity-75' : ''
                            }`}
                          >
                            {note.title}
                          </h3>
                          <p className="text-xs text-[var(--color-ink-body)] mt-0.5 leading-relaxed line-clamp-3 whitespace-pre-wrap">
                            {note.content}
                          </p>

                          {/* Meta Badges */}
                          <div className="flex items-center gap-1.5 flex-wrap mt-2">
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-medium bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border border-[var(--color-line)]">
                              {note.category}
                            </span>
                            {isHigh && (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-[var(--color-danger-soft)] text-[var(--color-danger)]">
                                High Priority
                              </span>
                            )}
                            {note.isResolved && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-[var(--color-valid-soft)] text-[var(--color-valid)]">
                                <Check className="w-2.5 h-2.5" />
                                Resolved
                              </span>
                            )}
                          </div>

                          {/* Attachment Card */}
                          {note.attachment && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="mt-2 flex items-center justify-between gap-2 p-2 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)]"
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                {getAttachmentIcon(note.attachment.name)}
                                <span
                                  className="text-[11px] font-medium text-[var(--color-ink)] truncate"
                                  title={note.attachment.name}
                                >
                                  {note.attachment.name}
                                </span>
                              </div>
                              <a
                                href={resolveAttachmentHref(note.attachment)}
                                onClick={(e) => handleDownloadAttachment(e, note.attachment)}
                                download={note.attachment.name}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-semibold text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] transition-colors shrink-0"
                              >
                                <Download className="w-3 h-3" />
                                <span>Download</span>
                              </a>
                            </div>
                          )}

                          {/* Action Row */}
                          <div
                            className="flex items-center justify-between mt-2.5 pt-1 text-[11px] text-[var(--color-ink-muted)]"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => {
                                  setInlineCommentNoteId((prev) =>
                                    prev === note.id ? null : note.id
                                  );
                                  setInlineCommentText('');
                                }}
                                className={`inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                  isInlineCommenting || commentsList.length > 0
                                    ? 'text-[var(--color-brand)] font-semibold'
                                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-brand)]'
                                }`}
                                title="Add or view comments"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span className="font-mono text-[11px]">
                                  {commentsList.length > 0
                                    ? `${commentsList.length} ${
                                        commentsList.length === 1 ? 'Comment' : 'Comments'
                                      }`
                                    : 'Comment'}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => toggleResolve(note.id)}
                                className={`inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                  note.isResolved
                                    ? 'text-[var(--color-valid)] font-semibold'
                                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-valid)]'
                                }`}
                                title={note.isResolved ? 'Mark unresolved' : 'Mark resolved'}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{note.isResolved ? 'Resolved' : 'Resolve'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => togglePin(note.id)}
                                className={`inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                  note.isPinned
                                    ? 'text-[var(--color-warning)] font-semibold'
                                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                                }`}
                                title={note.isPinned ? 'Unpin' : 'Pin note'}
                              >
                                <Pin className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {canDeleteNote(note) && (
                              <button
                                type="button"
                                onClick={() => deleteNote(note.id)}
                                className="p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] rounded transition-colors cursor-pointer"
                                title="Delete note"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {/* Inline Quick Comment Input Box */}
                          {isInlineCommenting && (
                            <form
                              onSubmit={(e) => handleSubmitInlineComment(e, note.id)}
                              onClick={(e) => e.stopPropagation()}
                              className="mt-2 pt-2 border-t border-[var(--color-line)] flex items-center gap-1.5"
                            >
                              <input
                                type="text"
                                autoFocus
                                value={inlineCommentText}
                                onChange={(e) => setInlineCommentText(e.target.value)}
                                placeholder={`Write a comment for ${note.authorName}...`}
                                className="flex-1 h-7 px-2.5 rounded-full bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[11px] text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] focus:outline-none focus:border-[var(--color-brand)]"
                              />
                              <button
                                type="submit"
                                disabled={isReplying || !inlineCommentText.trim()}
                                className="h-7 px-2.5 rounded-full bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white text-[10.5px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40 shrink-0"
                              >
                                <Send className="w-3 h-3" />
                                <span>Send</span>
                              </button>
                            </form>
                          )}

                          {/* Latest Comment Preview */}
                          {latestComment && (
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedNoteId(note.id);
                              }}
                              className="mt-2 pt-2 border-t border-[var(--color-line)]/60 flex items-center justify-between gap-2 text-[11px] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <div className="w-4 h-4 rounded-full bg-[var(--color-surface-sunken)] border border-[var(--color-line)] flex items-center justify-center text-[8.5px] font-bold text-[var(--color-ink)] shrink-0">
                                  {getInitials(latestComment.authorName)}
                                </div>
                                <span className="font-semibold text-[var(--color-ink)] shrink-0">
                                  {latestComment.authorName}:
                                </span>
                                <span className="truncate text-[var(--color-ink-body)]">
                                  {latestComment.content}
                                </span>
                              </div>
                              {commentsList.length > 1 && (
                                <span className="text-[10px] font-semibold text-[var(--color-brand)] shrink-0">
                                  View all ({commentsList.length})
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* ================================================================= */}
        {/* VIEW 2: CREATE / UPLOAD NEW NOTE VIEW                              */}
        {/* ================================================================= */}
        {!selectedNote && activeTab === 'create' && (
          <form
            onSubmit={handleSubmitNote}
            className="flex-1 overflow-y-auto p-4 space-y-3.5 sidebar-scroll"
          >
            {/* Author Identity Header */}
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--color-line)]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)] flex items-center justify-center font-bold text-xs shrink-0">
                  {getInitials(currentUserName)}
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-[var(--color-ink)] block truncate">
                    {currentUserName}
                  </span>
                  <span className="text-[10px] font-mono text-[var(--color-ink-muted)]">
                    Posting as {currentUserRole}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-7 px-2 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[11px] font-medium text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-brand)] cursor-pointer"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="h-7 px-2 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[11px] font-medium text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-brand)] cursor-pointer"
                >
                  <option value="Normal">Normal</option>
                  <option value="High">High Priority</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            {/* Subject / Title */}
            <div>
              <label className="block text-[10.5px] font-semibold text-[var(--color-ink-muted)] uppercase tracking-wider mb-1">
                Note Subject <span className="font-normal text-[var(--color-ink-faint)]">(optional)</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Q2 Fire Premium Reconciliation Note"
                className="w-full h-8 px-3 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-xs font-semibold text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] focus:outline-none focus:border-[var(--color-brand)] focus:bg-[var(--color-surface)]"
              />
            </div>

            {/* Note Content */}
            <div>
              <label className="block text-[10.5px] font-semibold text-[var(--color-ink-muted)] uppercase tracking-wider mb-1">
                Note Detail
              </label>
              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your operational note, instructions, or reconciliation findings for the team..."
                className="w-full p-3 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-xs text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] leading-relaxed focus:outline-none focus:border-[var(--color-brand)] focus:bg-[var(--color-surface)] resize-none"
              />
            </div>

            {/* File Attachment Drop / Browse */}
            <div>
              <label className="block text-[10.5px] font-semibold text-[var(--color-ink-muted)] uppercase tracking-wider mb-1">
                Supporting Attachment <span className="font-normal text-[var(--color-ink-faint)]">(Max 15 MB)</span>
              </label>
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileSelect}
                accept=".xlsx,.xls,.csv,.pdf,.docx,.doc,.png,.jpg,.jpeg,.txt"
                className="hidden"
              />

              {!attachment ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-3 px-3 rounded-[var(--radius-control)] border border-dashed border-[var(--color-line-strong)] bg-[var(--color-surface-sunken)]/40 hover:bg-[var(--color-surface-sunken)] hover:border-[var(--color-brand)] flex items-center justify-center gap-2 text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-brand)] transition-colors cursor-pointer"
                >
                  <Paperclip className="w-3.5 h-3.5" />
                  <span className="font-medium">Click to attach file (Excel, CSV, PDF, Image)</span>
                </button>
              ) : (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)]/25 border border-[var(--color-brand-line)]">
                  <div className="flex items-center gap-2 min-w-0">
                    {getAttachmentIcon(attachment.name)}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--color-ink)] truncate">
                        {attachment.name}
                      </p>
                      <span className="text-[10px] font-mono text-[var(--color-ink-muted)]">
                        {formatBytes(attachment.size)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveAttachment}
                    className="p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] rounded transition-colors cursor-pointer"
                    title="Remove attachment"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {attachmentError && (
                <p className="mt-1.5 text-[11px] font-semibold text-[var(--color-danger)] flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{attachmentError}</span>
                </p>
              )}
            </div>

            {/* Submit Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--color-line)]">
              <button
                type="button"
                onClick={() => setActiveTab('list')}
                className="px-3 py-1.5 rounded-[var(--radius-control)] text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !canSubmitNote}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[var(--radius-control)] text-xs font-semibold text-white bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] transition-colors cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Uploading...' : 'Save & Post Note'}</span>
              </button>
            </div>
          </form>
        )}

        {/* ================================================================= */}
        {/* VIEW 3: CLICKED NOTE DETAIL & COMMENTS VIEW                        */}
        {/* ================================================================= */}
        {selectedNote && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 sidebar-scroll">
              {/* Parent Note Card */}
              <div className="space-y-2.5 pb-3 border-b border-[var(--color-line)]">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)] flex items-center justify-center font-bold text-xs shrink-0">
                      {getInitials(selectedNote.authorName)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[var(--color-ink)] truncate">
                          {selectedNote.authorName}
                        </span>
                        <span className="font-mono text-[9.5px] px-1.5 py-0.2 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[var(--color-ink-muted)] font-semibold">
                          {selectedNote.authorRole || 'OPERATOR'}
                        </span>
                      </div>
                      <span className="text-[10.5px] font-mono text-[var(--color-ink-muted)] block">
                        {formatFullTimestamp(selectedNote.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => togglePin(selectedNote.id)}
                      className={`p-1.5 rounded-[var(--radius-control)] transition-colors cursor-pointer ${
                        selectedNote.isPinned
                          ? 'text-[var(--color-warning)] bg-[var(--color-warning-soft)]'
                          : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-sunken)]'
                      }`}
                      title={selectedNote.isPinned ? 'Unpin' : 'Pin'}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleResolve(selectedNote.id)}
                      className={`p-1.5 rounded-[var(--radius-control)] transition-colors cursor-pointer ${
                        selectedNote.isResolved
                          ? 'text-[var(--color-valid)] bg-[var(--color-valid-soft)]'
                          : 'text-[var(--color-ink-muted)] hover:text-[var(--color-valid)] hover:bg-[var(--color-surface-sunken)]'
                      }`}
                      title={selectedNote.isResolved ? 'Mark unresolved' : 'Mark resolved'}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                    {canDeleteNote(selectedNote) && (
                      <button
                        type="button"
                        onClick={() => {
                          deleteNote(selectedNote.id);
                          setSelectedNoteId(null);
                        }}
                        className="p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] rounded-[var(--radius-control)] transition-colors cursor-pointer"
                        title="Delete note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="text-[13px] font-bold text-[var(--color-ink)] leading-snug">
                  {selectedNote.title}
                </h3>

                <p className="text-xs text-[var(--color-ink-body)] leading-relaxed whitespace-pre-wrap">
                  {selectedNote.content}
                </p>

                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--color-surface-sunken)] text-[var(--color-ink)] border border-[var(--color-line)]">
                    {selectedNote.category}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--color-info-soft)] text-[var(--color-info)]">
                    {formatPriorityLabel(selectedNote.priority)} Priority
                  </span>
                  {selectedNote.isResolved && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--color-valid-soft)] text-[var(--color-valid)]">
                      <Check className="w-2.5 h-2.5" />
                      Resolved
                    </span>
                  )}
                </div>

                {selectedNote.attachment && (
                  <div className="flex items-center justify-between gap-2.5 p-2.5 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)]">
                    <div className="flex items-center gap-2 min-w-0">
                      {getAttachmentIcon(selectedNote.attachment.name)}
                      <div className="min-w-0">
                        <p
                          className="text-xs font-semibold text-[var(--color-ink)] truncate"
                          title={selectedNote.attachment.name}
                        >
                          {selectedNote.attachment.name}
                        </p>
                        <span className="text-[10px] font-mono text-[var(--color-ink-muted)]">
                          {formatBytes(selectedNote.attachment.size)}
                        </span>
                      </div>
                    </div>
                    <a
                      href={resolveAttachmentHref(selectedNote.attachment)}
                      onClick={(e) => handleDownloadAttachment(e, selectedNote.attachment)}
                      download={selectedNote.attachment.name}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-control)] text-[11px] font-semibold bg-[var(--color-brand)] text-white hover:bg-[var(--color-brand-hover)] transition-colors shrink-0"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download</span>
                    </a>
                  </div>
                )}
              </div>

              {/* Comments Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--color-ink-muted)] uppercase tracking-wider">
                    Comments ({(selectedNote.comments || []).length})
                  </span>
                </div>

                {(selectedNote.comments || []).length === 0 ? (
                  <div className="py-6 text-center rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)]/40 border border-dashed border-[var(--color-line)]">
                    <p className="text-xs text-[var(--color-ink-muted)]">
                      No comments yet. Write a comment below to discuss this note.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(selectedNote.comments || []).map((cmt, idx, arr) => {
                      const isLast = idx === arr.length - 1;
                      return (
                        <div key={cmt.id} className="flex items-start gap-2.5">
                          <div className="flex flex-col items-center shrink-0">
                            <div className="w-7 h-7 rounded-full bg-[var(--color-surface-sunken)] border border-[var(--color-line-strong)] flex items-center justify-center font-bold text-[10.5px] text-[var(--color-ink)]">
                              {getInitials(cmt.authorName)}
                            </div>
                            {!isLast && (
                              <div className="w-[1.5px] h-4 bg-[var(--color-line)] mt-1 rounded-full" />
                            )}
                          </div>

                          <div className="flex-1 min-w-0 p-2.5 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)]/60 border border-[var(--color-line)]">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-xs font-semibold text-[var(--color-ink)] truncate">
                                  {cmt.authorName}
                                </span>
                                <span className="font-mono text-[9px] px-1.5 py-0.2 rounded bg-[var(--color-surface)] border border-[var(--color-line)] text-[var(--color-ink-muted)] font-semibold shrink-0">
                                  {cmt.authorRole || 'OPERATOR'}
                                </span>
                                <span className="text-[10px] font-mono text-[var(--color-ink-muted)] shrink-0">
                                  • {formatRelativeTime(cmt.createdAt)}
                                </span>
                              </div>

                              {canDeleteComment(cmt) && (
                                <button
                                  type="button"
                                  onClick={() => deleteComment(selectedNote.id, cmt.id)}
                                  className="p-0.5 text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] transition-colors cursor-pointer"
                                  title="Delete comment"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-[var(--color-ink-body)] leading-relaxed whitespace-pre-wrap">
                              {cmt.content}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Sticky Comment Composer Bar */}
            <form
              onSubmit={handleSubmitReply}
              className="p-2.5 border-t border-[var(--color-line)] bg-[var(--color-surface)] flex items-center gap-2 shrink-0"
            >
              <div className="w-7 h-7 rounded-full bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)] flex items-center justify-center font-bold text-[10px] shrink-0">
                {getInitials(currentUserName)}
              </div>
              <input
                ref={replyInputRef}
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Comment on ${selectedNote.authorName}'s note...`}
                className="flex-1 h-8 px-3 rounded-full bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-xs text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] focus:outline-none focus:border-[var(--color-brand)]"
              />
              <button
                type="submit"
                disabled={isReplying || !replyText.trim()}
                className="w-8 h-8 rounded-full bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 shrink-0"
                title="Send comment"
                aria-label="Send comment"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
