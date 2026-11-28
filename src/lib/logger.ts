/**
 * Lightweight structured logger to avoid raw console.log clutter while
 * preserving warn/error diagnostics for server routes and client fallbacks.
 */
export const logger = {
  /** Emit an informational message in server/non-test environments. */
  info(scope: string, message: string, meta?: Record<string, unknown>): void {
    if (process.env.NODE_ENV === 'test') return;
    const suffix = meta ? ` ${JSON.stringify(meta)}` : '';
    console.info(`[${scope}] ${message}${suffix}`);
  },

  /** Emit a warning message. */
  warn(scope: string, message: string, error?: unknown): void {
    const detail = error instanceof Error ? error.message : error ? String(error) : '';
    console.warn(`[${scope}] ${message}${detail ? `: ${detail}` : ''}`);
  },

  /** Emit an error message. */
  error(scope: string, message: string, error?: unknown): void {
    const detail = error instanceof Error ? error.message : error ? String(error) : '';
    console.error(`[${scope}] ${message}${detail ? `: ${detail}` : ''}`);
  },
};
