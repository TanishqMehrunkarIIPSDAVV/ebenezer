export function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    code: 'NOT_FOUND'
  });
}

export function errorHandler(error, req, res, next) {
  const status = error.statusCode || error.status || 500;
  res.status(status).json({
    success: false,
    message: status === 500 ? 'Internal server error' : error.message,
    code: error.code || 'INTERNAL_ERROR'
  });
}
