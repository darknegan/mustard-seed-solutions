import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

import { jwtMatchesStoredTokenVersion, readTokenVersionFromPayload } from '../../../shared/jwt-session.js';
import { env } from '../config/env.js';
import { getSupabase } from '../config/supabase.js';

export interface AuthPayload {
  userId: string;
  email: string;
  role: string;
  tokenVersion?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers['authorization'];

  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or malformed authorization header.' });
    return;
  }

  const token = header.slice(7);

  let payload: AuthPayload & Record<string, unknown>;
  try {
    payload = jwt.verify(token, env.jwtSecret) as AuthPayload & Record<string, unknown>;
  } catch {
    res.status(401).json({ error: 'Invalid or expired token.' });
    return;
  }

  const jwtVersion = readTokenVersionFromPayload(payload);
  const supabase = getSupabase();
  const { data: userRow, error } = await supabase
    .from('users')
    .select('token_version')
    .eq('id', payload.userId)
    .maybeSingle();

  if (error || !userRow) {
    res.status(401).json({ error: 'Invalid or expired token.' });
    return;
  }

  const storedVersion =
    typeof userRow.token_version === 'number' && Number.isInteger(userRow.token_version)
      ? userRow.token_version
      : 0;

  if (!jwtMatchesStoredTokenVersion(jwtVersion, storedVersion)) {
    res.status(401).json({ error: 'Invalid or expired token.' });
    return;
  }

  req.user = {
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
    tokenVersion: jwtVersion,
  };
  next();
}