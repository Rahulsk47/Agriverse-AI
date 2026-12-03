import { Request, Response, NextFunction } from 'express';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  const message = err instanceof Error ? err.message : 'Unexpected server error';

  if (message.startsWith('UNAUTHORIZED:')) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: message.replace('UNAUTHORIZED:', '').trim(),
      },
    });
  }

  if (message.startsWith('INVALID_CREDENTIALS:') || message.startsWith('INVALID_REFRESH_TOKEN:')) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_CREDENTIALS',
        message: message.split(':').slice(1).join(':').trim(),
      },
    });
  }

  if (message.startsWith('FORBIDDEN:')) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'FORBIDDEN',
        message: message.replace('FORBIDDEN:', '').trim(),
      },
    });
  }

  if (message.startsWith('NOT_FOUND:') || message.startsWith('USER_NOT_FOUND:')) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: message.split(':').slice(1).join(':').trim(),
      },
    });
  }

  if (message.startsWith('USER_ALREADY_EXISTS:')) {
    return res.status(409).json({
      success: false,
      error: {
        code: 'CONFLICT',
        message: message.replace('USER_ALREADY_EXISTS:', '').trim(),
      },
    });
  }

  if (message.startsWith('VALIDATION_ERROR:') || message.startsWith('INVALID_RESET_TOKEN:')) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: message.split(':').slice(1).join(':').trim(),
      },
    });
  }

  console.error('[AgriVerse API Error]:', err);
  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An internal server error occurred. Please try again later.',
    },
  });
}
