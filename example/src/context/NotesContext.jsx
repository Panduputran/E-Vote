/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNotifications } from './NotificationContext';
import { useAuth } from './AuthContext';
import {
  getNotesApi,
  createNoteApi,
  updateNoteApi,
  deleteNoteApi,
  uploadNoteAttachmentApi,
} from '../api/borderoApi';

const LOCAL_STORAGE_KEY = 'indore_notes_v2';
const COMMENTS_STORAGE_KEY = 'indore_note_comments_v2';

function loadStoredCommentsMap() {
  try {
    const raw = localStorage.getItem(COMMENTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveStoredCommentsMap(map) {
  try {
    localStorage.setItem(COMMENTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function normalizeNoteRecord(n, commentsMap = {}) {
  const rawTags = Array.isArray(n.tags) ? n.tags : [];
  const tagComments = [];
  let priorityFromTag = null;
  let resolvedFromTag = false;

  rawTags.forEach((t) => {
    if (typeof t === 'string') {
      if (t.startsWith('cmt:')) {
        try {
          const parsed = JSON.parse(t.slice(4));
          if (parsed && parsed.id) tagComments.push(parsed);
        } catch {
          // ignore malformed tag comment
        }
      } else if (['High', 'Low', 'Normal', 'Tinggi', 'Rendah'].includes(t)) {
        priorityFromTag = t;
      } else if (t === '__RESOLVED__') {
        resolvedFromTag = true;
      }
    }
  });

  const existingComments = Array.isArray(n.comments) ? n.comments : [];
  const storedForNote = Array.isArray(commentsMap[n.id]) ? commentsMap[n.id] : [];
  const mergedCommentsMap = new Map();
  [...tagComments, ...existingComments, ...storedForNote].forEach((c) => {
    if (c && c.id) mergedCommentsMap.set(c.id, c);
  });
  const mergedComments = Array.from(mergedCommentsMap.values()).sort(
    (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
  );

  const attachmentsList = Array.isArray(n.attachments) ? n.attachments : [];
  const primaryAttachment = n.attachment || attachmentsList[0] || null;

  return {
    ...n,
    authorName: n.authorName || n.author_name || n.author || 'Treaty Operator',
    authorRole: n.authorRole || n.author_role || 'OPERATOR',
    createdAt: n.createdAt || n.created_at || new Date().toISOString(),
    isPinned: Boolean(n.isPinned ?? n.is_pinned),
    isResolved: Boolean(n.isResolved ?? resolvedFromTag),
    priority: n.priority || priorityFromTag || 'Normal',
    attachment: primaryAttachment,
    attachments: attachmentsList,
    comments: mergedComments,
  };
}

const NotesContext = createContext({
  notes: [],
  activeNotesCount: 0,
  totalNotes: 0,
  loading: false,
  addNote: () => {},
  deleteNote: () => {},
  togglePin: () => {},
  toggleResolve: () => {},
  addComment: () => {},
  deleteComment: () => {},
  fetchNotes: () => {},
});

export function NotesProvider({ children }) {
  const { addNotification } = useNotifications();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const [notes, setNotes] = useState(() => {
    try {
      localStorage.removeItem('indore_notes_v1');
      localStorage.removeItem('indore_note_comments_v1');
      const commentsMap = loadStoredCommentsMap();
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed
            .filter((n) => !String(n.id).startsWith('note-init-'))
            .map((n) => normalizeNoteRecord(n, commentsMap));
        }
      }
      return [];
    } catch {
      return [];
    }
  });

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    try {
      const dbNotes = await getNotesApi();
      if (Array.isArray(dbNotes)) {
        const commentsMap = loadStoredCommentsMap();
        setNotes((prev) => {
          const prevMap = new Map(prev.map((p) => [p.id, p]));
          const dbIds = new Set(dbNotes.map((n) => n.id));
          const normalizedDb = dbNotes.map((n) => {
            const prevItem = prevMap.get(n.id);
            return normalizeNoteRecord(
              {
                ...n,
                isResolved: prevItem?.isResolved ?? n.isResolved,
                comments: prevItem?.comments || [],
              },
              commentsMap
            );
          });
          const localOnly = prev
            .filter((p) => !dbIds.has(p.id) && String(p.id).startsWith('note-local-'))
            .map((p) => normalizeNoteRecord(p, commentsMap));
          const merged = [...normalizedDb, ...localOnly];
          try {
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
          } catch {
            // ignore
          }
          return merged;
        });
      }
    } catch (err) {
      console.warn('[-] Failed to sync notes from server (using local cache):', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => fetchNotes());
  }, [fetchNotes]);

  // Otomatis sinkronisasi catatan dari database segera setelah user terautentikasi
  useEffect(() => {
    if (user?.id || user?.username) {
      queueMicrotask(() => fetchNotes());
    }
  }, [user?.id, user?.username, fetchNotes]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(notes));
    } catch (err) {
      console.warn('Failed to persist notes to localStorage:', err);
    }
  }, [notes]);

  const activeNotesCount = notes.filter((n) => !n.isResolved).length;
  const totalNotes = notes.length;

  const addNote = useCallback(
    async ({ title, category, priority, content, attachment, authorName, authorRole }) => {
      const author =
        authorName ||
        user?.full_name ||
        user?.username ||
        user?.email?.split('@')[0] ||
        'Operator';
      const role = authorRole || user?.role_code || user?.role || 'OPERATOR';
      const email = user?.email || '';

      const tempId = `note-local-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const newNote = normalizeNoteRecord({
        id: tempId,
        title: title || 'Team Note',
        category: category || 'General',
        priority: priority || 'Normal',
        content: content || '',
        authorName: author,
        authorRole: role,
        authorEmail: email,
        createdAt: new Date().toISOString(),
        attachment: attachment || null,
        attachments: attachment
          ? [
              {
                id: `att-temp-${Date.now()}`,
                name: attachment.name,
                size: attachment.size,
                type: attachment.type,
                url: attachment.dataUrl || null,
                dataUrl: attachment.dataUrl || null,
              },
            ]
          : [],
        comments: [],
        isPinned: false,
        isResolved: false,
      });

      setNotes((prev) => [newNote, ...prev]);

      try {
        addNotification({
          title: `New Note: ${newNote.title}`,
          message: `Recorded by ${author} (${role}) in ${newNote.category}${
            attachment ? ` with attachment ${attachment.name}` : ''
          }.`,
          category: 'note',
          type: priority === 'High' || priority === 'Tinggi' ? 'warning' : 'info',
          actionUrl: '#open-notes',
        });
      } catch (e) {
        console.warn('Could not dispatch note notification:', e);
      }

      try {
        const createdDbNote = await createNoteApi({
          title: newNote.title,
          content: newNote.content,
          category: newNote.category,
          tags: [newNote.priority, newNote.category],
          is_pinned: false,
          author_name: author,
          author_role: role,
        });

        if (createdDbNote?.id) {
          let updatedAttachments = createdDbNote.attachments || [];
          let uploadedAtt = null;

          if (attachment?.rawFile) {
            try {
              uploadedAtt = await uploadNoteAttachmentApi(
                createdDbNote.id,
                attachment.rawFile
              );
              if (uploadedAtt) {
                updatedAttachments = [uploadedAtt];
              }
            } catch (attErr) {
              console.warn('[-] Failed to upload note attachment:', attErr);
            }
          }

          const commentsMap = loadStoredCommentsMap();
          const mergedAttachment = uploadedAtt
            ? {
                ...uploadedAtt,
                dataUrl: attachment?.dataUrl || uploadedAtt.url,
              }
            : updatedAttachments[0] || newNote.attachment;

          setNotes((prev) =>
            prev.map((n) =>
              n.id === tempId
                ? normalizeNoteRecord(
                    {
                      ...createdDbNote,
                      authorName: createdDbNote.author_name || newNote.authorName,
                      authorRole: createdDbNote.author_role || newNote.authorRole,
                      priority: newNote.priority,
                      attachment: mergedAttachment,
                      attachments: mergedAttachment ? [mergedAttachment] : updatedAttachments,
                      comments: n.comments || [],
                      isResolved: false,
                    },
                    commentsMap
                  )
                : n
            )
          );
        }
      } catch (syncErr) {
        console.warn('[-] Note saved locally; server sync pending:', syncErr);
      }

      return newNote;
    },
    [addNotification, user]
  );

  const deleteNote = useCallback(async (id) => {
    let previousNotes = [];
    setNotes((prev) => {
      previousNotes = prev;
      return prev.filter((n) => n.id !== id);
    });
    try {
      await deleteNoteApi(id);
    } catch (e) {
      console.warn(`[-] Failed to delete note id=${id}:`, e);
      // Rollback state lokal jika gagal atau ditolak server (403 Forbidden)
      setNotes(previousNotes);
      const errorMsg = e.response?.data?.detail || e.message || 'Anda tidak memiliki izin untuk menghapus catatan ini.';
      alert(typeof errorMsg === 'string' ? errorMsg : 'Gagal menghapus catatan: Anda tidak memiliki izin.');
    }
  }, []);

  const togglePin = useCallback(async (id) => {
    let nextPinned = false;
    setNotes((prev) =>
      prev.map((n) => {
        if (n.id === id) {
          nextPinned = !(n.isPinned || n.is_pinned);
          return { ...n, isPinned: nextPinned, is_pinned: nextPinned };
        }
        return n;
      })
    );

    try {
      await updateNoteApi(id, { is_pinned: nextPinned });
    } catch (e) {
      console.warn(`[-] Failed to update pin for note id=${id}:`, e);
    }
  }, []);

  const toggleResolve = useCallback(async (id) => {
    let updatedTagsForApi = null;
    setNotes((prev) =>
      prev.map((n) => {
        if (n.id !== id) return n;
        const nextResolved = !n.isResolved;
        const baseTags = (
          Array.isArray(n.tags) ? n.tags : [n.priority || 'Normal', n.category || 'General']
        ).filter((t) => typeof t === 'string' && t !== '__RESOLVED__');
        updatedTagsForApi = nextResolved ? [...baseTags, '__RESOLVED__'] : baseTags;
        return { ...n, isResolved: nextResolved, tags: updatedTagsForApi };
      })
    );

    if (updatedTagsForApi && !String(id).startsWith('note-local-')) {
      try {
        await updateNoteApi(id, { tags: updatedTagsForApi });
      } catch {
        // ignore
      }
    }
  }, []);

  const addComment = useCallback(
    async (noteId, contentText) => {
      if (!noteId || !String(contentText || '').trim()) return null;

      const author =
        user?.full_name ||
        user?.username ||
        user?.email?.split('@')[0] ||
        'Treaty Operator';
      const role = user?.role_code || user?.role || 'OPERATOR';

      const newComment = {
        id: `cmt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        authorName: author,
        authorRole: role,
        content: String(contentText).trim(),
        createdAt: new Date().toISOString(),
      };

      const commentsMap = loadStoredCommentsMap();
      const existingList = Array.isArray(commentsMap[noteId]) ? commentsMap[noteId] : [];
      const updatedList = [...existingList, newComment];
      commentsMap[noteId] = updatedList;
      saveStoredCommentsMap(commentsMap);

      let targetNoteTitle = 'Team Note';
      let updatedTagsForApi = null;

      setNotes((prev) =>
        prev.map((n) => {
          if (n.id !== noteId) return n;
          targetNoteTitle = n.title || targetNoteTitle;
          const nextComments = [...(n.comments || []), newComment];
          const baseTags = (Array.isArray(n.tags) ? n.tags : [n.priority || 'Normal', n.category || 'General']).filter(
            (t) => typeof t === 'string' && !t.startsWith('cmt:')
          );
          updatedTagsForApi = [
            ...baseTags,
            ...nextComments.map((c) => `cmt:${JSON.stringify(c)}`),
          ];
          return {
            ...n,
            comments: nextComments,
            tags: updatedTagsForApi,
          };
        })
      );

      try {
        addNotification({
          title: `New Reply: ${targetNoteTitle}`,
          message: `${author} commented: "${newComment.content.slice(0, 80)}${newComment.content.length > 80 ? '...' : ''}"`,
          category: 'note',
          type: 'info',
          actionUrl: '#open-notes',
        });
      } catch {
        // ignore notification error
      }

      if (updatedTagsForApi) {
        try {
          await updateNoteApi(noteId, { tags: updatedTagsForApi });
        } catch {
          // Local storage already persists comments for all team members
        }
      }

      return newComment;
    },
    [user, addNotification]
  );

  const deleteComment = useCallback(async (noteId, commentId) => {
    if (!noteId || !commentId) return;

    const commentsMap = loadStoredCommentsMap();
    if (Array.isArray(commentsMap[noteId])) {
      commentsMap[noteId] = commentsMap[noteId].filter((c) => c.id !== commentId);
      saveStoredCommentsMap(commentsMap);
    }

    let updatedTagsForApi = null;
    setNotes((prev) =>
      prev.map((n) => {
        if (n.id !== noteId) return n;
        const nextComments = (n.comments || []).filter((c) => c.id !== commentId);
        const baseTags = (Array.isArray(n.tags) ? n.tags : [n.priority || 'Normal', n.category || 'General']).filter(
          (t) => typeof t === 'string' && !t.startsWith('cmt:')
        );
        updatedTagsForApi = [
          ...baseTags,
          ...nextComments.map((c) => `cmt:${JSON.stringify(c)}`),
        ];
        return {
          ...n,
          comments: nextComments,
          tags: updatedTagsForApi,
        };
      })
    );

    if (updatedTagsForApi) {
      try {
        await updateNoteApi(noteId, { tags: updatedTagsForApi });
      } catch {
        // ignore
      }
    }
  }, []);

  return (
    <NotesContext.Provider
      value={{
        notes,
        activeNotesCount,
        totalNotes,
        loading,
        addNote,
        deleteNote,
        togglePin,
        toggleResolve,
        addComment,
        deleteComment,
        fetchNotes,
      }}
    >
      {children}
    </NotesContext.Provider>
  );
}

export function useNotes() {
  return useContext(NotesContext);
}
