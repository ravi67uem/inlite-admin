'use client'

import React, { useState } from 'react'
import Link from 'next/link'

export type ContentItemUI = {
  id: string
  customId: string
  clientId: string
  clientName: string
  format: string
  rawDate: string
  postingDate: string
  headline: string
  ownerId: string
  ownerName: string
  status: string
  driveAssetLink: string
}

type ClientOption = { id: string; name: string }
type OwnerOption = { id: string; name: string }

type Props = {
  initialItems: ContentItemUI[]
  clientOptions: ClientOption[]
  ownerOptions: OwnerOption[]
}

const statusDisplayMap: Record<string, { label: string; bg: string; color: string; className: string }> = {
  '1_scripting': { label: '1. Scripting', bg: '#f1f5f9', color: '#475569', className: 'st-script' },
  '2_ready_for_shoot': { label: '2. Ready for Shoot', bg: '#e0f2fe', color: '#0369a1', className: 'st-ready' },
  '3_in_edit': { label: '3. In Edit', bg: '#fef3c7', color: '#b45309', className: 'st-progress' },
  '4_internal_review': { label: '4. Internal Review', bg: '#f3e8ff', color: '#7e22ce', className: 'st-review' },
  '5_client_approval': { label: '5. Client Approval', bg: '#ffedd5', color: '#c2410c', className: 'st-approval' },
  '6_scheduled_live': { label: '6. Scheduled / Live', bg: '#dcfce7', color: '#15803d', className: 'st-live' },
}

const formatDisplayMap: Record<string, string> = {
  reel_video: 'Reel (Video)',
  carousel: 'Carousel (5 Slides)',
  static_graphic: 'Static Graphic',
  ugc_reel: 'UGC Reel',
  ai_reel_ad: 'AI Reel (Meta Ad)',
  linkedin_post: 'LinkedIn Post',
  instagram_reel: 'Instagram Reel',
  offer_card: 'Static Offer Card',
}

export default function PipelineDashboard({ initialItems, clientOptions, ownerOptions }: Props) {
  const [items, setItems] = useState<ContentItemUI[]>(initialItems)
  const [clientFilter, setClientFilter] = useState('ALL')
  const [ownerFilter, setOwnerFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [monthFilter, setMonthFilter] = useState('ALL')
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')
  const [search, setSearch] = useState('')
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  // Edit modal
  const [editingItem, setEditingItem] = useState<ContentItemUI | null>(null)
  const [editFormData, setEditFormData] = useState({
    customId: '',
    clientId: '',
    format: 'reel_video',
    postingDate: '',
    headline: '',
    ownerId: '',
    status: '1_scripting',
    driveAssetLink: '',
  })
  const [isSaving, setIsSaving] = useState(false)
  const [isDuplicating, setIsDuplicating] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 3500)
  }

  const handleStatusChange = async (itemId: string, newStatus: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, status: newStatus } : item))
    )

    try {
      const res = await fetch('/api/pipeline/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: itemId, status: newStatus }),
      })

      if (res.ok) {
        showToast(`✅ Status updated to: ${statusDisplayMap[newStatus]?.label || newStatus}`)
      } else {
        showToast('⚠️ Could not persist to MongoDB.')
      }
    } catch {
      showToast('⚠️ Update failed.')
    }
  }

  const handleDuplicate = async (itemId: string) => {
    try {
      setIsDuplicating(itemId)
      const res = await fetch('/api/pipeline/duplicate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: itemId }),
      })

      if (res.ok) {
        showToast('📋 Row duplicated successfully!')
        const refreshRes = await fetch('/api/pipeline/items')
        if (refreshRes.ok) {
          const data = await refreshRes.json()
          setItems(data.items || [])
        }
      } else {
        showToast('⚠️ Failed to duplicate row.')
      }
    } catch {
      showToast('⚠️ Error duplicating row.')
    } finally {
      setIsDuplicating(null)
    }
  }

  const handleOpenEdit = (item: ContentItemUI) => {
    setEditingItem(item)
    let formattedDate = ''
    if (item.rawDate) {
      try {
        formattedDate = new Date(item.rawDate).toISOString().split('T')[0]
      } catch {
        formattedDate = ''
      }
    }

    setEditFormData({
      customId: item.customId,
      clientId: item.clientId,
      format: item.format,
      postingDate: formattedDate,
      headline: item.headline,
      ownerId: item.ownerId,
      status: item.status,
      driveAssetLink: item.driveAssetLink,
    })
  }

  const handleSaveEdit = async () => {
    if (!editingItem) return

    try {
      setIsSaving(true)
      const res = await fetch('/api/pipeline/update-item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingItem.id,
          customId: editFormData.customId,
          client: editFormData.clientId || null,
          format: editFormData.format,
          headline: editFormData.headline,
          postingDate: editFormData.postingDate || null,
          primaryOwner: editFormData.ownerId || null,
          status: editFormData.status,
          driveAssetLink: editFormData.driveAssetLink,
        }),
      })

      if (res.ok) {
        showToast(`✅ Saved changes for: ${editFormData.customId}`)
        setEditingItem(null)
        const refreshRes = await fetch('/api/pipeline/items')
        if (refreshRes.ok) {
          const data = await refreshRes.json()
          setItems(data.items || [])
        }
      } else {
        showToast('⚠️ Failed to save changes.')
      }
    } catch {
      showToast('⚠️ Error saving item.')
    } finally {
      setIsSaving(false)
    }
  }

  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()

  const filteredItems = items.filter((item) => {
    const matchClient = clientFilter === 'ALL' || item.clientName === clientFilter
    const matchOwner = ownerFilter === 'ALL' || item.ownerName === ownerFilter
    const matchStatus = statusFilter === 'ALL' || item.status === statusFilter

    let matchMonth = true
    if (monthFilter !== 'ALL' && item.rawDate) {
      const itemDate = new Date(item.rawDate)
      const itemYear = itemDate.getFullYear()
      const itemMonth = itemDate.getMonth()

      if (monthFilter === 'PRESENT') {
        matchMonth = itemYear === currentYear && itemMonth === currentMonth
      } else if (monthFilter === 'LAST') {
        const lastMonthIndex = currentMonth === 0 ? 11 : currentMonth - 1
        const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear
        matchMonth = itemYear === lastMonthYear && itemMonth === lastMonthIndex
      } else if (monthFilter === 'CUSTOM') {
        if (customStartDate && customEndDate) {
          const start = new Date(customStartDate)
          const end = new Date(customEndDate)
          end.setHours(23, 59, 59, 999)
          matchMonth = itemDate >= start && itemDate <= end
        } else if (customStartDate) {
          const start = new Date(customStartDate)
          matchMonth = itemDate >= start
        } else if (customEndDate) {
          const end = new Date(customEndDate)
          end.setHours(23, 59, 59, 999)
          matchMonth = itemDate <= end
        }
      }
    }

    const q = search.toLowerCase()
    const matchSearch =
      !q ||
      item.headline.toLowerCase().includes(q) ||
      item.customId.toLowerCase().includes(q) ||
      item.clientName.toLowerCase().includes(q) ||
      item.driveAssetLink.toLowerCase().includes(q)

    return matchClient && matchOwner && matchStatus && matchMonth && matchSearch
  })

  const total = items.length
  const liveCount = items.filter((i) => i.status === '6_scheduled_live').length
  const inProgressCount = items.filter((i) => i.status === '3_in_edit').length
  const reviewCount = items.filter(
    (i) => i.status === '4_internal_review' || i.status === '5_client_approval'
  ).length
  const readyShootCount = items.filter((i) => i.status === '2_ready_for_shoot').length

  const currentMonthName = now.toLocaleString('default', { month: 'short' })
  const lastMonthDate = new Date(currentYear, currentMonth - 1, 1)
  const lastMonthName = lastMonthDate.toLocaleString('default', { month: 'short' })

  const copyForSheets = () => {
    const headers = [
      'ID',
      'Client',
      'Format',
      'Posting Date',
      'Hook / Headline',
      'Owner',
      'Status',
      'Drive Asset Link / File Name',
    ]

    let tsv = headers.join('\t') + '\n'

    filteredItems.forEach((row) => {
      const r = [
        row.customId,
        row.clientName,
        formatDisplayMap[row.format] || row.format,
        row.postingDate,
        row.headline,
        row.ownerName,
        statusDisplayMap[row.status]?.label || row.status,
        row.driveAssetLink,
      ]
      tsv += r.map((c) => (c || '').replace(/\t/g, ' ')).join('\t') + '\n'
    })

    navigator.clipboard.writeText(tsv).then(() => {
      showToast(`📋 Copied ${filteredItems.length} rows to clipboard!`)
    })
  }

  return (
    <div className="wrapper">
      <div className="header-bar">
        <div className="header-title">
          <h1>INLITE MEDIA • MASTER CONTENT PIPELINE</h1>
          <p>Production Tracker &amp; Client Workflow • Powered by Payload CMS &amp; MongoDB</p>
        </div>
        <div className="action-group">
          <button className="btn btn-gold" onClick={copyForSheets}>
            📋 Copy for Google Sheets
          </button>
          <Link className="btn btn-payload" href="/admin" target="_blank">
            ⚙ Open Payload Admin Panel
          </Link>
        </div>
      </div>

      <div className="stats-pills">
        <div className="stat-pill">
          Total Items: <strong>{total}</strong>
        </div>
        <div className="stat-pill" style={{ borderLeft: '4px solid #10b981' }}>
          🟢 Live / Scheduled: <strong>{liveCount}</strong>
        </div>
        <div className="stat-pill" style={{ borderLeft: '4px solid #f59e0b' }}>
          🟡 In Progress / Edit: <strong>{inProgressCount}</strong>
        </div>
        <div className="stat-pill" style={{ borderLeft: '4px solid #8b5cf6' }}>
          🟣 Review &amp; Approval: <strong>{reviewCount}</strong>
        </div>
        <div className="stat-pill" style={{ borderLeft: '4px solid #0284c7' }}>
          🔵 Ready for Shoot: <strong>{readyShootCount}</strong>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-item">
          <label style={{ color: '#f5ce65' }}>📅 Month:</label>
          <select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)}>
            <option value="ALL">All Months</option>
            <option value="PRESENT">Present Month ({currentMonthName})</option>
            <option value="LAST">Last Month ({lastMonthName})</option>
            <option value="CUSTOM">Custom Range</option>
          </select>
        </div>

        {monthFilter === 'CUSTOM' && (
          <div className="filter-item">
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
            />
            <span style={{ fontSize: '12px', color: '#94a3b8' }}>to</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
            />
          </div>
        )}

        <div className="filter-item">
          <label>Client:</label>
          <select value={clientFilter} onChange={(e) => setClientFilter(e.target.value)}>
            <option value="ALL">All Clients ({clientOptions.length})</option>
            {clientOptions.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-item">
          <label>Owner:</label>
          <select value={ownerFilter} onChange={(e) => setOwnerFilter(e.target.value)}>
            <option value="ALL">All Owners ({ownerOptions.length})</option>
            {ownerOptions.map((o) => (
              <option key={o.id} value={o.name}>
                {o.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-item">
          <label>Status:</label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="1_scripting">1. Scripting</option>
            <option value="2_ready_for_shoot">2. Ready for Shoot</option>
            <option value="3_in_edit">3. In Edit</option>
            <option value="4_internal_review">4. Internal Review</option>
            <option value="5_client_approval">5. Client Approval</option>
            <option value="6_scheduled_live">6. Scheduled / Live</option>
          </select>
        </div>

        <div className="filter-item" style={{ flex: 1, minWidth: 200 }}>
          <label>Search:</label>
          <input
            type="text"
            placeholder="Search headline, ID, or asset link..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%' }}
          />
        </div>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Client</th>
              <th>Format</th>
              <th>Posting Date</th>
              <th>Hook / Topic Headline</th>
              <th>Primary Owner</th>
              <th>Status (Quick Change)</th>
              <th>Drive Asset Link / File Name</th>
              <th style={{ textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: '36px', color: '#64748b' }}>
                  No pipeline items match the active filters.
                </td>
              </tr>
            ) : (
              filteredItems.map((item) => {
                const statusMeta = statusDisplayMap[item.status] || {
                  label: item.status,
                  className: 'st-script',
                }

                return (
                  <tr key={item.id}>
                    <td>
                      <span className="tag-id">{item.customId}</span>
                    </td>
                    <td>
                      <span className="client-tag">{item.clientName}</span>
                    </td>
                    <td>{formatDisplayMap[item.format] || item.format}</td>
                    <td>
                      <strong>{item.postingDate}</strong>
                    </td>
                    <td style={{ maxWidth: 300 }}>{item.headline}</td>
                    <td>
                      <strong>{item.ownerName}</strong>
                    </td>
                    <td>
                      <select
                        className={`status-select ${statusMeta.className}`}
                        value={item.status}
                        onChange={(e) => handleStatusChange(item.id, e.target.value)}
                      >
                        <option value="1_scripting">1. Scripting</option>
                        <option value="2_ready_for_shoot">2. Ready for Shoot</option>
                        <option value="3_in_edit">3. In Edit</option>
                        <option value="4_internal_review">4. Internal Review</option>
                        <option value="5_client_approval">5. Client Approval</option>
                        <option value="6_scheduled_live">6. Scheduled / Live</option>
                      </select>
                    </td>
                    <td>
                      {item.driveAssetLink ? (
                        item.driveAssetLink.startsWith('http') ? (
                          <a
                            href={item.driveAssetLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="link-drive"
                          >
                            {item.driveAssetLink.length > 22
                              ? item.driveAssetLink.substring(0, 20) + '...'
                              : item.driveAssetLink}
                          </a>
                        ) : (
                          <span style={{ color: '#334155', fontWeight: '600' }}>{item.driveAssetLink}</span>
                        )
                      ) : (
                        <span style={{ color: '#94a3b8' }}>—</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="btn"
                          style={{
                            background: '#fef3c7',
                            color: '#b45309',
                            padding: '4px 8px',
                            fontSize: '11px',
                          }}
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => handleDuplicate(item.id)}
                          disabled={isDuplicating === item.id}
                          className="btn"
                          style={{
                            background: '#e0f2fe',
                            color: '#0369a1',
                            padding: '4px 8px',
                            fontSize: '11px',
                          }}
                        >
                          {isDuplicating === item.id ? '⏳' : '📋 Copy'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Modal */}
      {editingItem && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '12px',
              padding: '24px',
              width: '100%',
              maxWidth: '620px',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              color: '#0f172a',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800' }}>
                ✏️ Edit Pipeline Item: {editingItem.customId}
              </h3>
              <button
                onClick={() => setEditingItem(null)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#64748b',
                  fontSize: '18px',
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                  ID
                </label>
                <input
                  type="text"
                  value={editFormData.customId}
                  onChange={(e) => setEditFormData({ ...editFormData, customId: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    fontSize: '13px',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                  Client Brand
                </label>
                <select
                  value={editFormData.clientId}
                  onChange={(e) => setEditFormData({ ...editFormData, clientId: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    fontSize: '13px',
                  }}
                >
                  <option value="">Select Client...</option>
                  {clientOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                  Format
                </label>
                <select
                  value={editFormData.format}
                  onChange={(e) => setEditFormData({ ...editFormData, format: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    fontSize: '13px',
                  }}
                >
                  <option value="reel_video">Reel (Video)</option>
                  <option value="carousel">Carousel (5 Slides)</option>
                  <option value="static_graphic">Static Graphic</option>
                  <option value="ugc_reel">UGC Reel</option>
                  <option value="ai_reel_ad">AI Reel (Meta Ad)</option>
                  <option value="linkedin_post">LinkedIn Post</option>
                  <option value="instagram_reel">Instagram Reel</option>
                  <option value="offer_card">Offer / Promo Card</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                  Target Posting Date
                </label>
                <input
                  type="date"
                  value={editFormData.postingDate}
                  onChange={(e) => setEditFormData({ ...editFormData, postingDate: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '7px 10px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    fontSize: '13px',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                  Primary Owner
                </label>
                <select
                  value={editFormData.ownerId}
                  onChange={(e) => setEditFormData({ ...editFormData, ownerId: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    fontSize: '13px',
                  }}
                >
                  <option value="">Unassigned</option>
                  {ownerOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                  Status
                </label>
                <select
                  value={editFormData.status}
                  onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    fontSize: '13px',
                  }}
                >
                  <option value="1_scripting">1. Scripting</option>
                  <option value="2_ready_for_shoot">2. Ready for Shoot</option>
                  <option value="3_in_edit">3. In Edit</option>
                  <option value="4_internal_review">4. Internal Review</option>
                  <option value="5_client_approval">5. Client Approval</option>
                  <option value="6_scheduled_live">6. Scheduled / Live</option>
                </select>
              </div>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                Hook / Topic Headline
              </label>
              <textarea
                rows={2}
                value={editFormData.headline}
                onChange={(e) => setEditFormData({ ...editFormData, headline: e.target.value })}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  fontSize: '13px',
                }}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '4px' }}>
                Drive Asset Link / File Name
              </label>
              <input
                type="text"
                placeholder="https://drive.google.com/... or filename.mp4"
                value={editFormData.driveAssetLink}
                onChange={(e) => setEditFormData({ ...editFormData, driveAssetLink: e.target.value })}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  fontSize: '13px',
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setEditingItem(null)}
                style={{
                  background: '#f1f5f9',
                  color: '#475569',
                  border: '1px solid #cbd5e1',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  fontWeight: '600',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={isSaving}
                className="btn btn-gold"
                style={{ padding: '8px 20px', fontSize: '13px' }}
              >
                {isSaving ? 'Saving...' : '💾 Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMessage && <div className="toast">{toastMessage}</div>}
    </div>
  )
}
