import { NextResponse } from 'next/server';

/** Typed discriminated union for fallible operations. */
export type Result<T, E = ApiError> =
  | { ok: true; data: T }
  | { ok: false; error: E };

/** Standardised API error payload shape. */
export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

/** Uniform JSON error envelope returned by all SVAS API routes. */
export interface ApiErrorResponseBody {
  error: ApiError;
}

/** Construct a success Result. */
export function ok<T>(data: T): Result<T, never> {
  return { ok: true, data };
}

/** Construct a failure Result. */
export function err<E = ApiError>(error: E): Result<never, E> {
  return { ok: false, error };
}

/** Build a NextResponse with a uniform JSON error payload. */
export function apiErrorResponse(
  code: string,
  message: string,
  status: number,
  details?: unknown,
  headers?: Record<string, string>
): NextResponse<ApiErrorResponseBody> {
  const error: ApiError = details !== undefined ? { code, message, details } : { code, message };
  return NextResponse.json({ error }, { status, headers });
}
