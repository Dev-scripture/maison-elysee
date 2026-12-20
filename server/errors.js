export class ApiError extends Error {
  constructor(status, message, details) {
    super(message)
    this.status = status
    this.details = details
  }
}

export function wrap(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next)
  }
}

export function notFound(req, res) {
  res.status(404).json({ error: 'Not found.' })
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)

  if (error instanceof ApiError) {
    return res.status(error.status).json({
      error: error.message,
      ...(error.details ? { details: error.details } : {}),
    })
  }

  if (error?.name === 'ZodError') {
    return res.status(400).json({
      error: 'Please check the details you entered.',
      details: error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    })
  }

  if (error?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'That image is larger than 6 MB.' })
  }

  console.error('[maison-elysee] Unhandled error:', error)
  return res.status(500).json({
    error: 'Something went wrong on our side. Please try again.',
  })
}
