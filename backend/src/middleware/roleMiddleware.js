import { sendError } from '../utils/responseHandler.js';

export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 'Authentication required.', 401);
    }

    if (!allowedRoles.includes(req.user.role) && req.user.role !== 'SUPER_ADMIN' && req.user.role !== 'ADMIN') {
      return sendError(res, `Forbidden: Role '${req.user.role}' is not authorized to access this resource.`, 403);
    }

    next();
  };
}

export function checkPermission(requiredPermission) {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 'Authentication required.', 401);
    }

    if (req.user.role === 'SUPER_ADMIN' || req.user.role === 'ADMIN') {
      return next();
    }

    const userPerms = req.user.permissions || [];
    if (!userPerms.includes(requiredPermission)) {
      return sendError(res, `Forbidden: Missing required permission '${requiredPermission}'.`, 403);
    }

    next();
  };
}

