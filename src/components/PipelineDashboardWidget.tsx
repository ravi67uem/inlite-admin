'use client'

import React, { useEffect, useState } from 'react'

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

const statusDisplayMap: Record<string, { label: string; bg: string; color: string; className: string }> = {
  '3_in_edit': { label: '1. In Edit', bg: '#fef3c7', color: '#b45309', className: 'st-progress' },
  '5_client_approval': { label: '2. Client Approval', bg: '#ffedd5', color: '#c2410c', className: 'st-approval' },
  '6_scheduled_live': { label: '3. Scheduled / Live', bg: '#dcfce7', color: '#15803d', className: 'st-live' },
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

export const PipelineDashboardWidget: React.FC = () => {
  const [items, setItems] = useState<ContentItemUI[]>([])
  const [clientOptions, setClientOptions] = useState<ClientOption[]>([])
  const [ownerOptions, setOwnerOptions] = useState<OwnerOption[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [clientFilter, setClientFilter] = useState('ALL')
  const [ownerFilter, setOwnerFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [monthFilter, setMonthFilter] = useState('ALL') // ALL | PRESENT | LAST | CUSTOM
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')
  const [search, setSearch] = useState('')

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  // Edit Modal State
  const [editingItem, setEditingItem] = useState<ContentItemUI | null>(null)
  const [editFormData, setEditFormData] = useState({
    clientId: '',
    format: 'reel_video',
    postingDate: '',
    ownerId: '',
    status: '3_in_edit',
  })
  const [isSaving, setIsSaving] = useState(false)
  const [isDuplicating, setIsDuplicating] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 3500)
  }

  const fetchData = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/pipeline/items')
      if (res.ok) {
        const data = await res.json()
        setItems(data.items || [])
        setClientOptions(data.clientOptions || [])
        setOwnerOptions(data.ownerOptions || [])
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Quick inline status change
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
        showToast('⚠️ Could not persist status to MongoDB.')
      }
    } catch {
      showToast('⚠️ Error updating status.')
    }
  }

  // Duplicate item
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
        await fetchData()
      } else {
        showToast('⚠️ Failed to duplicate row.')
      }
    } catch {
      showToast('⚠️ Error duplicating row.')
    } finally {
      setIsDuplicating(null)
    }
  }

  const handleDelete = async (item: ContentItemUI) => {
    if (
      !window.confirm(
        `Delete ${formatDisplayMap[item.format] || item.format} for ${item.clientName}? This cannot be undone.`,
      )
    ) {
      return
    }

    try {
      setIsDeleting(item.id)
      const res = await fetch('/api/pipeline/delete-item', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id }),
      })

      if (res.ok) {
        setItems((prev) => prev.filter((currentItem) => currentItem.id !== item.id))
        showToast('🗑️ Pipeline item deleted.')
      } else {
        const errorData = (await res.json().catch(() => null)) as { error?: string } | null
        showToast(`⚠️ ${errorData?.error || 'Failed to delete pipeline item.'}`)
      }
    } catch (error) {
      showToast(`⚠️ ${error instanceof Error ? error.message : 'Error deleting pipeline item.'}`)
    } finally {
      setIsDeleting(null)
    }
  }

  // Open Edit Modal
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
      clientId: item.clientId,
      format: item.format,
      postingDate: formattedDate,
      ownerId: item.ownerId,
      status: item.status,
    })
  }

  // Save Edit Changes
  const handleSaveEdit = async () => {
    if (!editingItem) return

    try {
      setIsSaving(true)
      const res = await fetch('/api/pipeline/update-item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingItem.id,
          client: editFormData.clientId || null,
          format: editFormData.format,
          postingDate: editFormData.postingDate || null,
          primaryOwner: editFormData.ownerId || null,
          status: editFormData.status,
        }),
      })

      if (res.ok) {
        showToast('✅ Saved pipeline item')
        setEditingItem(null)
        await fetchData()
      } else {
        const errorData = (await res.json().catch(() => null)) as { error?: string } | null
        showToast(`⚠️ ${errorData?.error || `Save failed (${res.status})`}`)
      }
    } catch (error) {
      showToast(`⚠️ ${error instanceof Error ? error.message : 'Error saving item.'}`)
    } finally {
      setIsSaving(false)
    }
  }

  // Month date ranges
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
      item.clientName.toLowerCase().includes(q) ||
      item.ownerName.toLowerCase().includes(q)

    return matchClient && matchOwner && matchStatus && matchMonth && matchSearch
  })

  // Quick stats
  const total = filteredItems.length
  const liveCount = filteredItems.filter((i) => i.status === '6_scheduled_live').length
  const inProgressCount = filteredItems.filter((i) => i.status === '3_in_edit').length
  const reviewCount = filteredItems.filter((i) => i.status === '5_client_approval').length
  const readyShootCount = 0

  const currentMonthName = now.toLocaleString('default', { month: 'short' })
  const lastMonthDate = new Date(currentYear, currentMonth - 1, 1)
  const lastMonthName = lastMonthDate.toLocaleString('default', { month: 'short' })

  return (
    <div
      style={{
        marginTop: '28px',
        marginBottom: '48px',
        background: '#070d1e',
        border: '1px solid rgba(245, 206, 101, 0.25)',
        borderRadius: '14px',
        padding: '24px',
        color: '#f8fafc',
        boxShadow: '0 12px 36px rgba(0,0,0,0.4)',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '20px',
          paddingBottom: '16px',
          borderBottom: '1px solid rgba(245, 206, 101, 0.15)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                background: '#f5ce65',
                color: '#050c1f',
                padding: '4px 10px',
                borderRadius: '6px',
                fontWeight: '800',
                fontSize: '11px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Inlite Media
            </span>
            <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#ffffff', margin: 0 }}>
              Master Content Pipeline
            </h2>
          </div>
          <p style={{ margin: '4px 0 0 0', fontSize: '12.5px', color: '#94a3b8' }}>
            Production tracking, column editing, quick duplicating &amp; month filtering
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={fetchData}
            style={{
              background: 'rgba(255,255,255,0.08)',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.15)',
              padding: '8px 14px',
              borderRadius: '8px',
              fontWeight: '600',
              fontSize: '12px',
              cursor: 'pointer',
            }}
          >
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '18px' }}>
        <div
          style={{
            background: '#0c1736',
            border: '1px solid rgba(255,255,255,0.08)',
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '12px',
          }}
        >
          Total Items: <strong style={{ color: '#fff', fontSize: '14px' }}>{total}</strong>
        </div>
        <div
          style={{
            background: '#0c1736',
            border: '1px solid rgba(255,255,255,0.08)',
            borderLeft: '4px solid #10b981',
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '12px',
          }}
        >
          🟢 Live / Scheduled: <strong style={{ color: '#fff' }}>{liveCount}</strong>
        </div>
        <div
          style={{
            background: '#0c1736',
            border: '1px solid rgba(255,255,255,0.08)',
            borderLeft: '4px solid #f59e0b',
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '12px',
          }}
        >
          🟡 In Edit: <strong style={{ color: '#fff' }}>{inProgressCount}</strong>
        </div>
        <div
          style={{
            background: '#0c1736',
            border: '1px solid rgba(255,255,255,0.08)',
            borderLeft: '4px solid #8b5cf6',
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '12px',
          }}
        >
          🟣 Review / Approval: <strong style={{ color: '#fff' }}>{reviewCount}</strong>
        </div>
        <div
          style={{
            background: '#0c1736',
            border: '1px solid rgba(255,255,255,0.08)',
            borderLeft: '4px solid #0284c7',
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '12px',
          }}
        >
          🔵 Ready for Shoot: <strong style={{ color: '#fff' }}>{readyShootCount}</strong>
        </div>
      </div>

      {/* Filter Bar with Month Filter */}
      <div
        style={{
          background: '#0a132b',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '10px',
          padding: '14px 18px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '14px',
          alignItems: 'center',
          marginBottom: '18px',
        }}
      >
        {/* Month Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label style={{ fontSize: '11px', fontWeight: '800', color: '#f5ce65', textTransform: 'uppercase' }}>
            📅 Month:
          </label>
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: '6px',
              border: '1px solid rgba(245, 206, 101, 0.4)',
              background: '#050c1f',
              color: '#f5ce65',
              fontSize: '12px',
              fontWeight: '700',
            }}
          >
            <option value="ALL">All Months</option>
            <option value="PRESENT">Present Month ({currentMonthName})</option>
            <option value="LAST">Last Month ({lastMonthName})</option>
            <option value="CUSTOM">Custom Date Range</option>
          </select>
        </div>

        {monthFilter === 'CUSTOM' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              style={{
                padding: '5px 8px',
                borderRadius: '6px',
                border: '1px solid #1e293b',
                background: '#050c1f',
                color: '#fff',
                fontSize: '12px',
              }}
            />
            <span style={{ color: '#94a3b8', fontSize: '11px' }}>to</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              style={{
                padding: '5px 8px',
                borderRadius: '6px',
                border: '1px solid #1e293b',
                background: '#050c1f',
                color: '#fff',
                fontSize: '12px',
              }}
            />
          </div>
        )}

        {/* Client Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label style={{ fontSize: '11px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase' }}>
            Client:
          </label>
          <select
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: '6px',
              border: '1px solid #1e293b',
              background: '#050c1f',
              color: '#fff',
              fontSize: '12px',
            }}
          >
            <option value="ALL">All Clients ({clientOptions.length})</option>
            {clientOptions.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Owner Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label style={{ fontSize: '11px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase' }}>
            Owner:
          </label>
          <select
            value={ownerFilter}
            onChange={(e) => setOwnerFilter(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: '6px',
              border: '1px solid #1e293b',
              background: '#050c1f',
              color: '#fff',
              fontSize: '12px',
            }}
          >
            <option value="ALL">All Owners ({ownerOptions.length})</option>
            {ownerOptions.map((o) => (
              <option key={o.id} value={o.name}>
                {o.name}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label style={{ fontSize: '11px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase' }}>
            Status:
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: '6px',
              border: '1px solid #1e293b',
              background: '#050c1f',
              color: '#fff',
              fontSize: '12px',
            }}
          >
            <option value="ALL">All Statuses</option>
            <option value="3_in_edit">1. In Edit</option>
            <option value="5_client_approval">2. Client Approval</option>
            <option value="6_scheduled_live">3. Scheduled / Live</option>
          </select>
        </div>

        {/* Search */}
        <div style={{ flex: 1, minWidth: 180, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label style={{ fontSize: '11px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase' }}>
            Search:
          </label>
          <input
            type="text"
            placeholder="Search client or owner..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '6px 12px',
              borderRadius: '6px',
              border: '1px solid #1e293b',
              background: '#050c1f',
              color: '#fff',
              fontSize: '12px',
            }}
          />
        </div>
      </div>

      {/* Table */}
      <div
        style={{
          overflowX: 'auto',
          borderRadius: '10px',
          border: '1px solid rgba(255,255,255,0.08)',
          background: '#050c1f',
        }}
      >
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
            Loading content pipeline...
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#0b1633', borderBottom: '2px solid rgba(245, 206, 101, 0.2)' }}>
                <th style={{ padding: '12px 10px', color: '#fff', fontWeight: '700' }}>Client</th>
                <th style={{ padding: '12px 10px', color: '#fff', fontWeight: '700' }}>Format</th>
                <th style={{ padding: '12px 10px', color: '#fff', fontWeight: '700' }}>Posting Date</th>
                <th style={{ padding: '12px 10px', color: '#fff', fontWeight: '700' }}>Owner</th>
                <th style={{ padding: '12px 10px', color: '#fff', fontWeight: '700' }}>Status (Change)</th>
                <th style={{ padding: '12px 10px', color: '#f5ce65', fontWeight: '700', textAlign: 'center', minWidth: 150 }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '36px', color: '#94a3b8' }}>
                    No items match the active filters.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => {
                  const statusMeta = statusDisplayMap[item.status] || {
                    label: item.status,
                    bg: '#334155',
                    color: '#fff',
                    className: 'st-script',
                  }

                  return (
                    <tr
                      key={item.id}
                      style={{
                        borderBottom: '1px solid rgba(255,255,255,0.06)',
                        background: idx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)',
                      }}
                    >
                      {/* Client */}
                      <td style={{ padding: '10px', fontWeight: '700', color: '#fff' }}>{item.clientName}</td>

                      {/* Format */}
                      <td style={{ padding: '10px', color: '#94a3b8' }}>
                        {formatDisplayMap[item.format] || item.format}
                      </td>

                      {/* Posting Date */}
                      <td style={{ padding: '10px', color: '#e2e8f0', whiteSpace: 'nowrap' }}>
                        {item.postingDate}
                      </td>

                      {/* Owner */}
                      <td style={{ padding: '10px', fontWeight: '600', color: '#cbd5e1' }}>
                        {item.ownerName}
                      </td>

                      {/* Status */}
                      <td style={{ padding: '10px' }}>
                        <select
                          value={item.status}
                          onChange={(e) => handleStatusChange(item.id, e.target.value)}
                          style={{
                            padding: '4px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: '700',
                            background: statusMeta.bg,
                            color: statusMeta.color,
                            border: 'none',
                            cursor: 'pointer',
                            outline: 'none',
                          }}
                        >
                          <option value="3_in_edit">1. In Edit</option>
                          <option value="5_client_approval">2. Client Approval</option>
                          <option value="6_scheduled_live">3. Scheduled / Live</option>
                        </select>
                      </td>

                      {/* Actions: Edit, Duplicate & Delete */}
                      <td style={{ padding: '10px', textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button
                            onClick={() => handleOpenEdit(item)}
                            title="Edit this item's columns"
                            style={{
                              background: 'rgba(245, 206, 101, 0.15)',
                              color: '#f5ce65',
                              border: '1px solid rgba(245, 206, 101, 0.3)',
                              padding: '4px 8px',
                              borderRadius: '5px',
                              fontSize: '11px',
                              fontWeight: '700',
                              cursor: 'pointer',
                            }}
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() => handleDuplicate(item.id)}
                            disabled={isDuplicating === item.id}
                            title="Duplicate this row"
                            style={{
                              background: 'rgba(59, 130, 246, 0.15)',
                              color: '#93c5fd',
                              border: '1px solid rgba(59, 130, 246, 0.3)',
                              padding: '4px 8px',
                              borderRadius: '5px',
                              fontSize: '11px',
                              fontWeight: '700',
                              cursor: 'pointer',
                            }}
                          >
                            {isDuplicating === item.id ? '⏳' : '📋 Copy'}
                          </button>
                          <button
                            onClick={() => handleDelete(item)}
                            disabled={isDeleting === item.id}
                            title="Delete this pipeline item"
                            aria-label={`Delete ${item.clientName} pipeline item`}
                            style={{
                              background: 'rgba(239, 68, 68, 0.15)',
                              color: '#fca5a5',
                              border: '1px solid rgba(239, 68, 68, 0.3)',
                              padding: '4px 8px',
                              borderRadius: '5px',
                              fontSize: '11px',
                              fontWeight: '700',
                              cursor: isDeleting === item.id ? 'wait' : 'pointer',
                            }}
                          >
                            {isDeleting === item.id ? '⏳' : '🗑️ Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Edit Modal */}
      {editingItem && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#091124',
              border: '2px solid #f5ce65',
              borderRadius: '12px',
              padding: '24px',
              width: '100%',
              maxWidth: '620px',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 50px rgba(0,0,0,0.7)',
              color: '#fff',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#f5ce65' }}>
                ✏️ Edit Pipeline Item
              </h3>
              <button
                onClick={() => setEditingItem(null)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: '18px',
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#94a3b8', marginBottom: '4px' }}>
                  Client Brand
                </label>
                <select
                  value={editFormData.clientId}
                  onChange={(e) => setEditFormData({ ...editFormData, clientId: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid #1e293b',
                    background: '#050c1f',
                    color: '#fff',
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
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#94a3b8', marginBottom: '4px' }}>
                  Format
                </label>
                <select
                  value={editFormData.format}
                  onChange={(e) => setEditFormData({ ...editFormData, format: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid #1e293b',
                    background: '#050c1f',
                    color: '#fff',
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
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#94a3b8', marginBottom: '4px' }}>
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
                    border: '1px solid #1e293b',
                    background: '#050c1f',
                    color: '#fff',
                    fontSize: '13px',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#94a3b8', marginBottom: '4px' }}>
                  Primary Owner
                </label>
                <select
                  value={editFormData.ownerId}
                  onChange={(e) => setEditFormData({ ...editFormData, ownerId: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid #1e293b',
                    background: '#050c1f',
                    color: '#fff',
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
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#94a3b8', marginBottom: '4px' }}>
                  Status
                </label>
                <select
                  value={editFormData.status}
                  onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid #1e293b',
                    background: '#050c1f',
                    color: '#fff',
                    fontSize: '13px',
                  }}
                >
                  <option value="3_in_edit">1. In Edit</option>
                  <option value="5_client_approval">2. Client Approval</option>
                  <option value="6_scheduled_live">3. Scheduled / Live</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setEditingItem(null)}
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.15)',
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
                style={{
                  background: '#f5ce65',
                  color: '#050c1f',
                  border: 'none',
                  padding: '8px 20px',
                  borderRadius: '6px',
                  fontWeight: '700',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                {isSaving ? 'Saving...' : '💾 Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: '#10b981',
            color: '#fff',
            padding: '12px 20px',
            borderRadius: '8px',
            fontWeight: '700',
            fontSize: '13px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.4)',
            zIndex: 9999,
          }}
        >
          {toastMessage}
        </div>
      )}
    </div>
  )
}
