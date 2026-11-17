import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';
import { User } from '../models/User.js';
import { sendError } from '../utils/responseHandler.js';

export async function protect(req, res, next) {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return sendError(res, 'Not authorized. Please log in to continue.', 401);
  }

  try {
    const decoded = jwt.verify(token, ENV.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return sendError(res, 'User session invalid. Account may have been removed.', 401);
    }

    if (user.isBlocked) {
      return sendError(res, 'Your account has been suspended. Please contact platform support.', 403);
    }

    req.user = user;
    next();
  } catch (error) {
    return sendError(res, 'Session token expired or malformed.', 401);
  }
}

