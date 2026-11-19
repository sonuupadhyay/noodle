import { logger } from '../utils/logger.js';
import { sendError } from '../utils/responseHandler.js';

export function errorHandler(err, req, res, next) {
  logger.error(`[Unhandled Error] ${req.method} ${req.url}: ${err.message}`, { stack: err.stack });

  // Handle Mongoose Bad ObjectId
  if (err.name === 'CastError') {
    return sendError(res, `Resource not found with id ${err.value}`, 404);
  }

  // Handle Mongoose Duplicate Key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return sendError(res, `Duplicate entry for ${field}. Please use another value.`, 400);
  }

  // Handle Mongoose Validation Error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(val => val.message);
    return sendError(res, messages.join(', ') || 'Validation error', 400, messages);
  }

  // Handle JWT Error
  if (err.name === 'JsonWebTokenError') {
    return sendError(res, 'Invalid authentication token', 401);
  }

  if (err.name === 'TokenExpiredError') {
    return sendError(res, 'Authentication token expired', 401);
  }

  const statusCode = err.statusCode || 500;
  return sendError(res, err.message || 'Internal Server Error', statusCode);
}

