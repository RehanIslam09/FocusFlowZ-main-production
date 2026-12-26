/**
 * src/lib/notesApi.js
 *
 * Shared API helpers for notes + collections.
 * Updated to support hierarchical collections (parent_id).
 */

/* ─────────────────────────────────────────────────────────────
   createNote
─────────────────────────────────────────────────────────────── */
export async function createNote(
  supabase,
  { title, collection_id, subject, tags, content },
  userId,
) {
  const { data, error } = await supabase
    .from('user_notes')
    .insert({
      user_id: userId,
      title: title || 'Untitled',
      subject: subject || null,
      collection_id: collection_id || null,
      tags: tags || [],
      content: content || { type: 'doc', content: [{ type: 'paragraph' }] },
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

/* ─────────────────────────────────────────────────────────────
   createCollection
   Now accepts optional parent_id for nested folders.
─────────────────────────────────────────────────────────────── */
export async function createCollection(
  supabase,
  { name, icon, color, parent_id },
  userId,
) {
  const { data, error } = await supabase
    .from('note_collections')
    .insert({
      user_id: userId,
      name,
      icon: icon || '📁',
      color: color || '#c4913a',
      parent_id: parent_id || null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

/* ─────────────────────────────────────────────────────────────
   deleteNote
─────────────────────────────────────────────────────────────── */
export async function deleteNote(supabase, noteId) {
  const { error } = await supabase.from('user_notes').delete().eq('id', noteId);
  if (error) throw new Error(error.message);
}

export const PERMANENT_FOLDER_SLUGS = {
  SESSION_NOTES: '__permanent_session_notes__',
  FOCUS_NOTES: '__permanent_focus_notes__',
};

const PERMANENT_FOLDER_DEFS = [
  {
    slug: PERMANENT_FOLDER_SLUGS.SESSION_NOTES,
    name: 'Session Notes',
    icon: '🗒️',
    color: '#5b8fa8',
  },
  {
    slug: PERMANENT_FOLDER_SLUGS.FOCUS_NOTES,
    name: 'Focus Notes',
    icon: '🎯',
    color: '#6b9e6b',
  },
];

/* ─────────────────────────────────────────────────────────────
   ensurePermanentFolder / ensurePermanentFolders
   Looks up permanent folder by localStorage cache first, then
   queries note_collections before creating to prevent duplicates.
─────────────────────────────────────────────────────────────── */
export async function ensurePermanentFolder(supabase, userId, slug) {
  if (!supabase || !userId) return null;
  const def = PERMANENT_FOLDER_DEFS.find((d) => d.slug === slug);
  if (!def) return null;

  const cacheKey = `pf_${userId}_${def.slug}`;
  const cached = localStorage.getItem(cacheKey);
  if (cached) return cached;

  const { data: existingRows, error: lookupError } = await supabase
    .from('note_collections')
    .select('id')
    .eq('user_id', userId)
    .eq('name', def.name)
    .eq('icon', def.icon)
    .limit(1);

  if (lookupError) return null;

  if (existingRows?.[0]?.id) {
    localStorage.setItem(cacheKey, existingRows[0].id);
    return existingRows[0].id;
  }

  const { data: created, error: insertError } = await supabase
    .from('note_collections')
    .insert({
      user_id: userId,
      name: def.name,
      icon: def.icon,
      color: def.color,
      parent_id: null,
    })
    .select('id')
    .single();

  if (insertError || !created?.id) return null;
  localStorage.setItem(cacheKey, created.id);
  return created.id;
}

export async function ensurePermanentFolders(supabase, userId) {
  const ids = {};
  for (const def of PERMANENT_FOLDER_DEFS) {
    const id = await ensurePermanentFolder(supabase, userId, def.slug);
    if (id) ids[def.slug] = id;
  }
  return ids;
}

/* ─────────────────────────────────────────────────────────────
   deleteCollection
   Child collections cascade via DB (ON DELETE CASCADE).
   Notes are set to collection_id = null via app logic before deletion
   (or you can add a DB trigger to nullify them).
─────────────────────────────────────────────────────────────── */
export async function deleteCollection(supabase, collectionId) {
  const { error } = await supabase
    .from('note_collections')
    .delete()
    .eq('id', collectionId);
  if (error) throw new Error(error.message);
}
