import React, { useState } from 'react'
import { X, Upload, Loader, Plus, Trash2, CheckCircle, FileText } from 'lucide-react'
import { manuscriptsApi } from '../services/api'

const ARTICLE_TYPES = [
  'Research Article',
  'Review Paper',
  'Short Communication',
  'Technical Note',
  'Letter to the Editor',
]

const CURRENT_YEAR = new Date().getFullYear()

const emptyForm = () => ({
  title:         '',
  volume_number: '',
  year:          String(CURRENT_YEAR),
  issue_number:  '1',
  article_type:  'Research Article',
  abstract:      '',
  keywords:      '',
  doi:           '',
  page_start:    '',
  page_end:      '',
})

/**
 * Editor-in-Chief: upload a manuscript that was published in a previous
 * volume. It goes straight into the archive (and the home page) as a
 * published article under the chosen volume and year.
 */
export default function LegacyUploadModal({ open, onClose, volumes = [], onUploaded }) {
  const [form,    setForm]    = useState(emptyForm)
  const [authors, setAuthors] = useState([{ name: '', affiliation: '' }])
  const [file,    setFile]    = useState(null)
  const [saving,  setSaving]  = useState(false)
  const [error,   setError]   = useState('')
  const [success, setSuccess] = useState('')

  if (!open) return null

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }))

  // Picking an existing volume pre-fills its year
  const handleVolumeChange = (e) => {
    const value = e.target.value
    const vol   = volumes.find(v => String(v.volume_number) === value)
    setForm(f => ({ ...f, volume_number: value, year: vol ? String(vol.year) : f.year }))
  }

  const updateAuthor = (idx, key, value) =>
    setAuthors(list => list.map((a, i) => (i === idx ? { ...a, [key]: value } : a)))

  const reset = () => {
    setForm(emptyForm())
    setAuthors([{ name: '', affiliation: '' }])
    setFile(null)
    setError('')
  }

  const handleClose = () => {
    reset()
    setSuccess('')
    onClose?.()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    const cleanAuthors = authors
      .map(a => ({ name: a.name.trim(), affiliation: a.affiliation.trim() }))
      .filter(a => a.name)

    if (!form.title.trim())               return setError('Title is required.')
    if (!cleanAuthors.length)             return setError('Add at least one author.')
    if (!form.volume_number)              return setError('Volume number is required.')
    if (!form.year)                       return setError('Year is required.')
    if (!file)                            return setError('Please choose the manuscript file to upload.')
    if (form.page_start && form.page_end && Number(form.page_end) < Number(form.page_start))
      return setError('End page cannot be before start page.')

    setSaving(true)
    try {
      await manuscriptsApi.uploadLegacy({ ...form, title: form.title.trim(), authors: cleanAuthors }, file)
      setSuccess(`"${form.title.trim()}" was added to Volume ${form.volume_number} (${form.year}) and is now live on the site.`)
      reset()
      onUploaded?.()
    } catch (err) {
      setError(err.message || 'Upload failed.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40">
      <div className="bg-white rounded-t-2xl sm:rounded-xl shadow-2xl w-full sm:max-w-2xl p-5 sm:p-6 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-lg font-bold text-navy-900 flex items-center gap-2">
            <Upload size={18} /> Upload Previous Manuscript
          </h3>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <p className="text-sm text-gray-500 mb-5">
          Add a paper from an earlier volume. It is published straight to the archive and home page —
          no review workflow.
        </p>

        {success && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded text-sm text-green-700 flex items-start gap-2">
            <CheckCircle size={15} className="mt-0.5 flex-shrink-0" /> {success}
          </div>
        )}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-600">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="form-label">Title <span className="text-red-500">*</span></label>
            <input type="text" value={form.title} onChange={set('title')} className="form-input text-sm"
              placeholder="Full manuscript title" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="form-label">Volume <span className="text-red-500">*</span></label>
              <input type="number" min="1" list="legacy-volumes" value={form.volume_number}
                onChange={handleVolumeChange} className="form-input text-sm" placeholder="e.g. 1" />
              <datalist id="legacy-volumes">
                {volumes.map(v => (
                  <option key={v.id} value={v.volume_number}>{`Vol. ${v.volume_number} (${v.year})`}</option>
                ))}
              </datalist>
            </div>
            <div>
              <label className="form-label">Year written <span className="text-red-500">*</span></label>
              <input type="number" min="1900" max={CURRENT_YEAR + 1} value={form.year}
                onChange={set('year')} className="form-input text-sm" />
            </div>
            <div>
              <label className="form-label">Issue</label>
              <input type="number" min="1" value={form.issue_number}
                onChange={set('issue_number')} className="form-input text-sm" />
            </div>
          </div>
          <p className="text-xs text-gray-400 -mt-2">
            A volume that doesn't exist yet is created automatically.
          </p>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="form-label mb-0">Authors <span className="text-red-500">*</span></label>
              <button type="button" onClick={() => setAuthors(a => [...a, { name: '', affiliation: '' }])}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1">
                <Plus size={12} /> Add author
              </button>
            </div>
            <div className="space-y-2">
              {authors.map((a, idx) => (
                <div key={idx} className="flex gap-2">
                  <input type="text" value={a.name} placeholder="Full name"
                    onChange={e => updateAuthor(idx, 'name', e.target.value)}
                    className="form-input text-sm flex-1 min-w-0" />
                  <input type="text" value={a.affiliation} placeholder="Affiliation (optional)"
                    onChange={e => updateAuthor(idx, 'affiliation', e.target.value)}
                    className="form-input text-sm flex-1 min-w-0" />
                  {authors.length > 1 && (
                    <button type="button" onClick={() => setAuthors(list => list.filter((_, i) => i !== idx))}
                      className="text-gray-400 hover:text-red-600 px-1" title="Remove author">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="form-label">Article type</label>
              <select value={form.article_type} onChange={set('article_type')} className="form-input text-sm">
                {ARTICLE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">DOI <span className="text-gray-400 font-normal">(optional)</span></label>
              <input type="text" value={form.doi} onChange={set('doi')} className="form-input text-sm"
                placeholder="e.g. 10.12345/jcas.2021.001" />
            </div>
          </div>

          <div>
            <label className="form-label">Abstract <span className="text-gray-400 font-normal">(optional)</span></label>
            <textarea rows={4} value={form.abstract} onChange={set('abstract')}
              className="form-input text-sm resize-y" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="form-label">Keywords <span className="text-gray-400 font-normal">(comma separated)</span></label>
              <input type="text" value={form.keywords} onChange={set('keywords')} className="form-input text-sm" />
            </div>
            <div>
              <label className="form-label">First page</label>
              <input type="number" min="1" value={form.page_start} onChange={set('page_start')} className="form-input text-sm" />
            </div>
            <div>
              <label className="form-label">Last page</label>
              <input type="number" min="1" value={form.page_end} onChange={set('page_end')} className="form-input text-sm" />
            </div>
          </div>

          <div>
            <label className="form-label">Manuscript file <span className="text-red-500">*</span></label>
            <label className="flex items-center gap-3 p-3 border-2 border-dashed border-gray-200 rounded-lg cursor-pointer hover:border-navy-400 transition-colors">
              <FileText size={18} className="text-navy-600 flex-shrink-0" />
              <span className="text-sm text-gray-600 truncate">
                {file ? file.name : 'Choose a PDF or DOCX file…'}
              </span>
              <input type="file" accept=".pdf,.docx,.zip" className="sr-only"
                onChange={e => setFile(e.target.files?.[0] || null)} />
            </label>
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={handleClose} className="btn-outline flex-1 py-2 text-sm">
              {success ? 'Done' : 'Cancel'}
            </button>
            <button type="submit" disabled={saving}
              className="btn-primary flex-1 py-2 text-sm flex items-center justify-center gap-2 disabled:opacity-50">
              {saving
                ? <><Loader size={14} className="animate-spin" /> Uploading…</>
                : <><Upload size={14} /> Upload &amp; Publish</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
