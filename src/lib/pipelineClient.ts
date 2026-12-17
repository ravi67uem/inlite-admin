/**
 * Persists a pipeline item status update and returns a normalized result for UI feedback.
 */
export async function persistPipelineStatus(
  id: string,
  status: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/pipeline/update-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    })

    if (res.ok) {
      return { ok: true }
    }

    const errorData = (await res.json().catch(() => null)) as { error?: string } | null
    return {
      ok: false,
      error: errorData?.error
        ? `⚠️ Could not persist status: ${errorData.error}`
        : '⚠️ Could not persist status to MongoDB.',
    }
  } catch {
    return { ok: false, error: '⚠️ Error updating status.' }
  }
}
