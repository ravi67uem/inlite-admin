export const VALID_CONTENT_FORMATS = ['instagram_reel', 'carousel', 'static_graphic'] as const

export type ContentFormat = (typeof VALID_CONTENT_FORMATS)[number]

export const VALID_PIPELINE_STATUSES = [
  '3_in_edit',
  '5_client_approval',
  '6_scheduled_live',
] as const

export type PipelineStatus = (typeof VALID_PIPELINE_STATUSES)[number]

export const LEGACY_FORMAT_MAP: Record<string, ContentFormat> = {
  reel_video: 'instagram_reel',
  ugc_reel: 'instagram_reel',
  ai_reel_ad: 'instagram_reel',
  linkedin_post: 'static_graphic',
  offer_card: 'static_graphic',
}

export const LEGACY_STATUS_MAP: Record<string, PipelineStatus> = {
  '1_scripting': '3_in_edit',
  '2_ready_for_shoot': '3_in_edit',
  '4_internal_review': '5_client_approval',
}

/**
 * Maps current or legacy content format slugs to one of the three supported formats.
 */
export function normalizeContentFormat(format: unknown): ContentFormat | undefined {
  if (typeof format !== 'string') {
    return undefined
  }

  if ((VALID_CONTENT_FORMATS as readonly string[]).includes(format)) {
    return format as ContentFormat
  }

  return LEGACY_FORMAT_MAP[format]
}

/**
 * Type guard verifying that a status value matches one of the supported pipeline statuses.
 */
export function isValidPipelineStatus(status: unknown): status is PipelineStatus {
  return (
    typeof status === 'string' &&
    (VALID_PIPELINE_STATUSES as readonly string[]).includes(status)
  )
}

/**
 * Maps current or legacy pipeline status slugs to one of the three supported statuses.
 */
export function normalizePipelineStatus(status: unknown): PipelineStatus | undefined {
  if (typeof status !== 'string') {
    return undefined
  }

  if (isValidPipelineStatus(status)) {
    return status
  }

  return LEGACY_STATUS_MAP[status]
}

/**
 * Extracts a human-readable error message from Payload validation or database errors.
 */
export function extractPayloadErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null) {
    const maybeData = (error as { data?: unknown }).data
    if (typeof maybeData === 'object' && maybeData !== null) {
      const maybeErrors = (maybeData as { errors?: unknown }).errors
      if (Array.isArray(maybeErrors) && maybeErrors.length > 0) {
        const messages = maybeErrors
          .map((entry) => {
            if (typeof entry !== 'object' || entry === null) return null
            const msg = (entry as { message?: unknown }).message
            const path = (entry as { path?: unknown }).path
            if (typeof msg !== 'string' || !msg.trim()) return null
            return typeof path === 'string' && path.trim() ? `${path}: ${msg}` : msg
          })
          .filter((msg): msg is string => Boolean(msg))

        if (messages.length > 0) {
          return messages.join('; ')
        }
      }
    }
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  if (typeof error === 'object' && error !== null) {
    const msg = (error as { message?: unknown }).message
    if (typeof msg === 'string' && msg.trim()) {
      return msg
    }
  }

  return fallback
}

/**
 * Reads a valid HTTP status code from an error object if present.
 */
export function getErrorStatusCode(error: unknown, fallback = 500): number {
  if (typeof error === 'object' && error !== null) {
    const status = (error as { status?: unknown }).status
    if (typeof status === 'number' && status >= 400 && status <= 599) {
      return status
    }
  }
  return fallback
}
