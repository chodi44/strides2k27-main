import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Plus,
  Trash2,
  Upload,
  RotateCcw,
} from 'lucide-react';
import { useFestival } from '../context/FestivalContext';
import type { Department, FestivalInfo, MediaItem } from '../types/festival';
import { isValidHexColor, isValidHttpUrl, parseVideoUrl } from '../lib/validators';
import './AdminPage.css';

type AdminTab = 'departments' | 'festival' | 'media';

const EMPTY_DEPT: Department = {
  id: '',
  festival_name: '',
  department_name: '',
  logo_url: null,
  cover_image_url: null,
  website_url: null,
  accent_color: '#d4af37',
  display_order: 1,
  published: true,
};

export const AdminPage: React.FC = () => {
  const {
    festivalInfo,
    departments,
    mediaItems,
    isDemoMode,
    adminUser,
    isAdminAuthorized,
    authLoading,
    signInAdmin,
    signOutAdmin,
    saveDepartment,
    deleteDepartment,
    reorderDepartments,
    updateFestivalInfo,
    saveMediaItem,
    deleteMediaItem,
    uploadMediaFile,
    resetDemoData,
  } = useFestival();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('departments');

  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Department editor state
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [uploadPct, setUploadPct] = useState<number | null>(null);

  // Festival info form state
  const [infoForm, setInfoForm] = useState<FestivalInfo>(festivalInfo);

  // Media form state
  const [newMedia, setNewMedia] = useState<{
    title: string;
    media_type: 'image' | 'video';
    url: string;
    caption: string;
    published: boolean;
  }>({
    title: '',
    media_type: 'image',
    url: '',
    caption: '',
    published: true,
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await signInAdmin(email, password);
    if (res.error) setAuthError(res.error);
  };

  const handleDeptSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDept) return;
    setStatusMsg(null);

    const fest = editingDept.festival_name.trim();
    const dept = editingDept.department_name.trim();
    if (!fest || !dept) {
      setStatusMsg({ type: 'err', text: 'Festival name and department name are required.' });
      return;
    }

    if (editingDept.website_url && !isValidHttpUrl(editingDept.website_url)) {
      setStatusMsg({ type: 'err', text: 'Website URL must start with http:// or https://.' });
      return;
    }

    if (!isValidHexColor(editingDept.accent_color)) {
      setStatusMsg({ type: 'err', text: 'Accent color must be a 6-digit hex color (e.g. #d4af37).' });
      return;
    }

    const id =
      editingDept.id.trim() ||
      fest
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

    const res = await saveDepartment({
      ...editingDept,
      id,
      festival_name: fest,
      department_name: dept,
      website_url: editingDept.website_url?.trim() || null,
      logo_url: editingDept.logo_url?.trim() || null,
      cover_image_url: editingDept.cover_image_url?.trim() || null,
    });

    if (res.error) {
      setStatusMsg({ type: 'err', text: res.error });
    } else {
      setStatusMsg({ type: 'ok', text: `Saved ${fest}.` });
      setEditingDept(null);
    }
  };

  const handleFileUpload = async (
    file: File,
    field: 'logo_url' | 'cover_image_url' | 'media_url'
  ) => {
    setStatusMsg(null);
    setUploadPct(5);
    const res = await uploadMediaFile(file, field === 'media_url' ? 'gallery' : 'departments', (pct) =>
      setUploadPct(pct)
    );
    setUploadPct(null);
    if (res.error || !res.url) {
      setStatusMsg({ type: 'err', text: res.error || 'Upload failed.' });
      return;
    }

    if (field === 'media_url') {
      setNewMedia((prev) => ({ ...prev, url: res.url! }));
    } else if (editingDept) {
      setEditingDept({ ...editingDept, [field]: res.url });
    }
    setStatusMsg({ type: 'ok', text: 'Image uploaded.' });
  };

  const handleMoveDept = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= departments.length) return;
    const ids = departments.map((d) => d.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(target, 0, moved);
    const res = await reorderDepartments(ids);
    if (res.error) setStatusMsg({ type: 'err', text: res.error });
  };

  const handleInfoSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    const parsed = new Date(infoForm.inauguration_at);
    if (Number.isNaN(parsed.getTime())) {
      setStatusMsg({ type: 'err', text: 'Inauguration date/time must be a valid ISO timestamp.' });
      return;
    }
    const res = await updateFestivalInfo(infoForm);
    if (res.error) {
      setStatusMsg({ type: 'err', text: res.error });
    } else {
      setStatusMsg({ type: 'ok', text: 'Festival information updated.' });
    }
  };

  const handleMediaAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    if (!newMedia.title.trim() || !newMedia.url.trim()) {
      setStatusMsg({ type: 'err', text: 'Title and URL are required.' });
      return;
    }

    if (newMedia.media_type === 'video' && !parseVideoUrl(newMedia.url)) {
      setStatusMsg({
        type: 'err',
        text: 'Video URL must be a valid YouTube, Vimeo, or direct .mp4/.webm link.',
      });
      return;
    }

    if (
      newMedia.media_type === 'image' &&
      !isValidHttpUrl(newMedia.url) &&
      !newMedia.url.startsWith('data:image/')
    ) {
      setStatusMsg({ type: 'err', text: 'Image URL must start with http:// or https://.' });
      return;
    }

    const item: MediaItem = {
      id: crypto.randomUUID ? crypto.randomUUID() : `media-${Date.now()}`,
      title: newMedia.title.trim(),
      media_type: newMedia.media_type,
      url: newMedia.url.trim(),
      caption: newMedia.caption.trim() || null,
      display_order: mediaItems.length + 1,
      published: newMedia.published,
    };

    const res = await saveMediaItem(item);
    if (res.error) {
      setStatusMsg({ type: 'err', text: res.error });
    } else {
      setStatusMsg({ type: 'ok', text: 'Media item added.' });
      setNewMedia({ title: '', media_type: 'image', url: '', caption: '', published: true });
    }
  };

  return (
    <div className="admin-shell">
      <div className="container admin-container">
        <div className="admin-topbar">
          <Link to="/" className="btn-ghost">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to STRIDES 2K27</span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            {isDemoMode && (
              <span className="admin-demo-badge">
                Local Demo Mode (No Supabase credentials)
              </span>
            )}
            {isAdminAuthorized && adminUser && (
              <button type="button" className="btn-ghost" onClick={signOutAdmin}>
                <LogOut size={15} aria-hidden="true" />
                <span>Sign out ({adminUser.email})</span>
              </button>
            )}
          </div>
        </div>

        <h1 className="section-title" style={{ marginTop: '1.5rem' }}>
          Organiser Admin Portal
        </h1>

        {isDemoMode && (
          <div className="admin-banner admin-banner--info" role="status">
            <strong>Local Demo Mode Active:</strong> <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> are not configured. Changes here are saved in your
            browser’s <code>localStorage</code> for local testing only—remote persistence and
            production authentication are disabled until Supabase is configured.
          </div>
        )}

        {authLoading ? (
          <p style={{ color: 'var(--ivory-muted)' }}>Checking session...</p>
        ) : !isAdminAuthorized ? (
          <form onSubmit={handleLogin} className="admin-card admin-login-form">
            <h2 style={{ margin: '0 0 0.5rem', fontFamily: 'var(--font-heading)' }}>
              Authorised Organiser Sign In
            </h2>
            <p style={{ margin: '0 0 1.25rem', color: 'var(--ivory-muted)', fontSize: '0.92rem' }}>
              {isDemoMode
                ? 'Sign in with the configured organiser credentials.'
                : 'Sign in with an account listed in public.admin_users.'}
            </p>

            {authError && (
              <div className="admin-banner admin-banner--err" role="alert">
                <AlertCircle size={16} />
                <span>{authError}</span>
              </div>
            )}

            <div className="admin-field">
              <label htmlFor="admin-email">Email</label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
              />
            </div>

            <div className="admin-field">
              <label htmlFor="admin-password">Password</label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="btn-gold">
              Sign In
            </button>
          </form>
        ) : (
          <>
            <div className="admin-tabs" role="tablist" aria-label="Admin sections">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'departments'}
                className={`admin-tab ${activeTab === 'departments' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('departments')}
              >
                Departments ({departments.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'festival'}
                className={`admin-tab ${activeTab === 'festival' ? 'is-active' : ''}`}
                onClick={() => {
                  setInfoForm(festivalInfo);
                  setActiveTab('festival');
                }}
              >
                Festival Info &amp; Countdown
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'media'}
                className={`admin-tab ${activeTab === 'media' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('media')}
              >
                Media Gallery ({mediaItems.length})
              </button>

              {isDemoMode && (
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ marginLeft: 'auto', padding: '0.5rem 1rem', fontSize: '0.8rem' }}
                  onClick={() => {
                    resetDemoData();
                    setStatusMsg({ type: 'ok', text: 'Demo data reset to defaults.' });
                  }}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Reset Demo Data</span>
                </button>
              )}
            </div>

            {statusMsg && (
              <div
                className={`admin-banner ${
                  statusMsg.type === 'ok' ? 'admin-banner--ok' : 'admin-banner--err'
                }`}
                role="status"
              >
                {statusMsg.type === 'ok' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                <span>{statusMsg.text}</span>
              </div>
            )}

            {uploadPct !== null && (
              <div className="admin-progress" aria-label="Upload progress">
                <div className="admin-progress__bar" style={{ width: `${uploadPct}%` }} />
              </div>
            )}

            {/* DEPARTMENTS TAB */}
            {activeTab === 'departments' && (
              <div className="admin-section">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h2 style={{ margin: 0, fontFamily: 'var(--font-heading)' }}>Manage Departments</h2>
                  <button
                    type="button"
                    className="btn-gold"
                    onClick={() =>
                      setEditingDept({
                        ...EMPTY_DEPT,
                        display_order: departments.length + 1,
                      })
                    }
                  >
                    <Plus size={16} aria-hidden="true" />
                    <span>Add Department</span>
                  </button>
                </div>

                {editingDept && (
                  <form onSubmit={handleDeptSave} className="admin-card" style={{ marginBottom: '1.5rem' }}>
                    <h3 style={{ margin: '0 0 1rem', fontFamily: 'var(--font-heading)' }}>
                      {editingDept.id ? `Edit ${editingDept.festival_name}` : 'New Department'}
                    </h3>

                    <div className="admin-grid-2">
                      <div className="admin-field">
                        <label htmlFor="dept-fest-name">Festival Name *</label>
                        <input
                          id="dept-fest-name"
                          value={editingDept.festival_name}
                          onChange={(e) =>
                            setEditingDept({ ...editingDept, festival_name: e.target.value })
                          }
                          required
                        />
                      </div>

                      <div className="admin-field">
                        <label htmlFor="dept-name">Department Name *</label>
                        <input
                          id="dept-name"
                          value={editingDept.department_name}
                          onChange={(e) =>
                            setEditingDept({ ...editingDept, department_name: e.target.value })
                          }
                          required
                        />
                      </div>

                      <div className="admin-field">
                        <label htmlFor="dept-url">Deployment Website URL (https://...)</label>
                        <input
                          id="dept-url"
                          type="url"
                          placeholder="https://edatum.pragati.edu"
                          value={editingDept.website_url || ''}
                          onChange={(e) =>
                            setEditingDept({ ...editingDept, website_url: e.target.value || null })
                          }
                        />
                      </div>

                      <div className="admin-field">
                        <label htmlFor="dept-accent">Accent Color</label>
                        <input
                          id="dept-accent"
                          type="color"
                          value={editingDept.accent_color}
                          onChange={(e) =>
                            setEditingDept({ ...editingDept, accent_color: e.target.value })
                          }
                          style={{ height: '42px', padding: '0.25rem' }}
                        />
                      </div>

                      <div className="admin-field">
                        <label htmlFor="dept-logo-url">Logo URL or Upload</label>
                        <div className="admin-upload-row">
                          <input
                            id="dept-logo-url"
                            value={editingDept.logo_url || ''}
                            onChange={(e) =>
                              setEditingDept({ ...editingDept, logo_url: e.target.value || null })
                            }
                            placeholder="https://..."
                          />
                          <label className="btn-ghost admin-upload-btn">
                            <Upload size={14} aria-hidden="true" />
                            <span>Upload</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleFileUpload(f, 'logo_url');
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      <div className="admin-field">
                        <label htmlFor="dept-cover-url">Cover Image URL or Upload</label>
                        <div className="admin-upload-row">
                          <input
                            id="dept-cover-url"
                            value={editingDept.cover_image_url || ''}
                            onChange={(e) =>
                              setEditingDept({
                                ...editingDept,
                                cover_image_url: e.target.value || null,
                              })
                            }
                            placeholder="https://..."
                          />
                          <label className="btn-ghost admin-upload-btn">
                            <Upload size={14} aria-hidden="true" />
                            <span>Upload</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleFileUpload(f, 'cover_image_url');
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    <label className="admin-checkbox">
                      <input
                        type="checkbox"
                        checked={editingDept.published}
                        onChange={(e) =>
                          setEditingDept({ ...editingDept, published: e.target.checked })
                        }
                      />
                      <span>Published (visible to public visitors)</span>
                    </label>

                    <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem' }}>
                      <button type="submit" className="btn-gold">
                        Save Department
                      </button>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => setEditingDept(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                <div className="admin-list">
                  {departments.map((d, idx) => (
                    <div key={d.id} className="admin-list-row">
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--ivory)' }}>
                          {d.festival_name}{' '}
                          <span
                            className={`admin-pill ${d.published ? 'is-pub' : 'is-draft'}`}
                          >
                            {d.published ? 'Published' : 'Unpublished'}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.88rem', color: 'var(--ivory-muted)' }}>
                          {d.department_name}
                        </div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--ivory-dim)' }}>
                          {d.website_url ? d.website_url : 'Website coming soon'}
                        </div>
                      </div>

                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="btn-ghost admin-icon-btn"
                          onClick={() => handleMoveDept(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move ${d.festival_name} up`}
                        >
                          <ArrowUp size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost admin-icon-btn"
                          onClick={() => handleMoveDept(idx, 1)}
                          disabled={idx === departments.length - 1}
                          aria-label={`Move ${d.festival_name} down`}
                        >
                          <ArrowDown size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost"
                          style={{ padding: '0.45rem 0.9rem', fontSize: '0.82rem' }}
                          onClick={() =>
                            saveDepartment({ ...d, published: !d.published })
                          }
                        >
                          {d.published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          className="btn-ghost"
                          style={{ padding: '0.45rem 0.9rem', fontSize: '0.82rem' }}
                          onClick={() => setEditingDept(d)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-ghost admin-icon-btn"
                          style={{ borderColor: 'rgba(226, 92, 92, 0.4)', color: '#e25c5c' }}
                          onClick={() => deleteDepartment(d.id)}
                          aria-label={`Delete ${d.festival_name}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* FESTIVAL INFO TAB */}
            {activeTab === 'festival' && (
              <form onSubmit={handleInfoSave} className="admin-card">
                <h2 style={{ margin: '0 0 1.25rem', fontFamily: 'var(--font-heading)' }}>
                  Festival Details &amp; Inauguration Time
                </h2>

                <div className="admin-grid-2">
                  <div className="admin-field">
                    <label htmlFor="info-fest-name">Festival Name</label>
                    <input
                      id="info-fest-name"
                      value={infoForm.festival_name}
                      onChange={(e) => setInfoForm({ ...infoForm, festival_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="admin-field">
                    <label htmlFor="info-univ-name">University Name</label>
                    <input
                      id="info-univ-name"
                      value={infoForm.university_name}
                      onChange={(e) => setInfoForm({ ...infoForm, university_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="admin-field">
                    <label htmlFor="info-dates">Dates Label</label>
                    <input
                      id="info-dates"
                      value={infoForm.dates_label}
                      onChange={(e) => setInfoForm({ ...infoForm, dates_label: e.target.value })}
                      required
                    />
                  </div>
                  <div className="admin-field">
                    <label htmlFor="info-inaug">Inauguration ISO Timestamp (with timezone offset)</label>
                    <input
                      id="info-inaug"
                      value={infoForm.inauguration_at}
                      onChange={(e) => setInfoForm({ ...infoForm, inauguration_at: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="admin-field">
                  <label htmlFor="info-tagline">Tagline</label>
                  <input
                    id="info-tagline"
                    value={infoForm.tagline}
                    onChange={(e) => setInfoForm({ ...infoForm, tagline: e.target.value })}
                    required
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="info-location">Location</label>
                  <input
                    id="info-location"
                    value={infoForm.location}
                    onChange={(e) => setInfoForm({ ...infoForm, location: e.target.value })}
                    required
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="info-about">About Paragraphs (one per blank-line-separated block)</label>
                  <textarea
                    id="info-about"
                    rows={6}
                    value={infoForm.about_paragraphs.join('\n\n')}
                    onChange={(e) =>
                      setInfoForm({
                        ...infoForm,
                        about_paragraphs: e.target.value
                          .split(/\n\s*\n/)
                          .map((p) => p.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </div>

                <button type="submit" className="btn-gold">
                  Save Festival Info
                </button>
              </form>
            )}

            {/* MEDIA TAB */}
            {activeTab === 'media' && (
              <div className="admin-section">
                <form onSubmit={handleMediaAdd} className="admin-card" style={{ marginBottom: '1.5rem' }}>
                  <h2 style={{ margin: '0 0 1rem', fontFamily: 'var(--font-heading)' }}>
                    Add Gallery Image or Video
                  </h2>
                  <div className="admin-grid-2">
                    <div className="admin-field">
                      <label htmlFor="media-title">Title *</label>
                      <input
                        id="media-title"
                        value={newMedia.title}
                        onChange={(e) => setNewMedia({ ...newMedia, title: e.target.value })}
                        required
                      />
                    </div>
                    <div className="admin-field">
                      <label htmlFor="media-type">Media Type</label>
                      <select
                        id="media-type"
                        value={newMedia.media_type}
                        onChange={(e) =>
                          setNewMedia({
                            ...newMedia,
                            media_type: e.target.value as 'image' | 'video',
                          })
                        }
                      >
                        <option value="image">Image</option>
                        <option value="video">Video (YouTube / Vimeo / MP4)</option>
                      </select>
                    </div>
                  </div>

                  <div className="admin-field">
                    <label htmlFor="media-url">
                      {newMedia.media_type === 'image' ? 'Image URL or Upload *' : 'Video URL *'}
                    </label>
                    <div className="admin-upload-row">
                      <input
                        id="media-url"
                        value={newMedia.url}
                        onChange={(e) => setNewMedia({ ...newMedia, url: e.target.value })}
                        placeholder="https://..."
                        required
                      />
                      {newMedia.media_type === 'image' && (
                        <label className="btn-ghost admin-upload-btn">
                          <Upload size={14} aria-hidden="true" />
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleFileUpload(f, 'media_url');
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  <div className="admin-field">
                    <label htmlFor="media-caption">Caption (optional)</label>
                    <input
                      id="media-caption"
                      value={newMedia.caption}
                      onChange={(e) => setNewMedia({ ...newMedia, caption: e.target.value })}
                    />
                  </div>

                  <label className="admin-checkbox">
                    <input
                      type="checkbox"
                      checked={newMedia.published}
                      onChange={(e) => setNewMedia({ ...newMedia, published: e.target.checked })}
                    />
                    <span>Publish immediately to public gallery</span>
                  </label>

                  <div style={{ marginTop: '1rem' }}>
                    <button type="submit" className="btn-gold">
                      Add Media Item
                    </button>
                  </div>
                </form>

                <div className="admin-list">
                  {mediaItems.length === 0 ? (
                    <p style={{ color: 'var(--ivory-dim)' }}>
                      No media items yet. The public gallery remains hidden until at least one item is published.
                    </p>
                  ) : (
                    mediaItems.map((m) => (
                      <div key={m.id} className="admin-list-row">
                        <div>
                          <div style={{ fontWeight: 600 }}>
                            {m.title}{' '}
                            <span className={`admin-pill ${m.published ? 'is-pub' : 'is-draft'}`}>
                              {m.published ? 'Published' : 'Hidden'}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.84rem', color: 'var(--ivory-dim)' }}>
                            {m.media_type.toUpperCase()} · {m.url.slice(0, 64)}
                          </div>
                        </div>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="btn-ghost"
                            style={{ padding: '0.45rem 0.9rem', fontSize: '0.82rem' }}
                            onClick={() => saveMediaItem({ ...m, published: !m.published })}
                          >
                            {m.published ? 'Hide' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            className="btn-ghost admin-icon-btn"
                            style={{ borderColor: 'rgba(226, 92, 92, 0.4)', color: '#e25c5c' }}
                            onClick={() => deleteMediaItem(m.id)}
                            aria-label={`Delete ${m.title}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
