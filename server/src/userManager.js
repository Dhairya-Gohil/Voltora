import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { getDb, isFirebaseConfigured } from './firebase.js';

const JWT_SECRET =
  process.env.JWT_SECRET || 'voltora-dev-secret-change-in-production';
const TOKEN_EXPIRY = '30d';

export function getDbMode() {
  return isFirebaseConfigured() ? 'firebase' : 'unconfigured';
}

function requireDb() {
  const db = getDb();
  if (!db) {
    const err = new Error(
      'Firebase Firestore is not configured yet. Place your *-firebase-adminsdk-*.json key file in the project root (or set FIREBASE_SERVICE_ACCOUNT in .env) and restart the server.'
    );
    err.statusCode = 503;
    throw err;
  }
  return db;
}

export function sanitizeUser(user) {
  if (!user) return null;
  const {
    passwordHash: _passwordHash,
    resetToken: _resetToken,
    resetTokenExpiresAt: _resetTokenExpiresAt,
    devices: _devices,
    ...safe
  } = user;
  return safe;
}

export function generateToken(user) {
  return jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
    expiresIn: TOKEN_EXPIRY,
  });
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

export async function findUserById(id) {
  if (!id) return null;
  const db = requireDb();
  const snap = await db.collection('users').doc(String(id)).get();
  return snap.exists ? snap.data() : null;
}

export async function findUserByEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return null;
  const db = requireDb();
  const snap = await db
    .collection('users')
    .where('email', '==', clean)
    .limit(1)
    .get();
  return snap.empty ? null : snap.docs[0].data();
}

export async function findUserByUsername(username) {
  const clean = String(username || '').trim().toLowerCase();
  if (!clean) return null;
  const db = requireDb();
  const snap = await db
    .collection('users')
    .where('username', '==', clean)
    .limit(1)
    .get();
  return snap.empty ? null : snap.docs[0].data();
}

export async function createUser({ name, username, email, password }) {
  const db = requireDb();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(name || '').trim();
  const baseUsername = String(username || '')
    .trim()
    .toLowerCase() || cleanEmail.split('@')[0].replace(/[^a-z0-9_.-]/g, '') || 'user';

  const existingEmail = await findUserByEmail(cleanEmail);
  if (existingEmail) {
    const err = new Error('An account with this email already exists.');
    err.statusCode = 409;
    throw err;
  }

  let finalUsername = baseUsername;
  if (username) {
    const existingUsername = await findUserByUsername(finalUsername);
    if (existingUsername) {
      const err = new Error('This username is already taken.');
      err.statusCode = 409;
      throw err;
    }
  } else {
    const existingUsername = await findUserByUsername(finalUsername);
    if (existingUsername) {
      finalUsername = `${baseUsername}_${crypto.randomBytes(2).toString('hex')}`;
    }
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const id = `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

  const newUser = {
    id,
    name: cleanName || finalUsername,
    username: finalUsername,
    email: cleanEmail,
    passwordHash,
    createdAt: new Date().toISOString(),
    nextDeviceId: 1,
    nextChargeId: 1,
    devices: [],
  };

  await db.collection('users').doc(id).set(newUser);
  return newUser;
}

export async function authenticateUser(identifier, password) {
  requireDb();
  const clean = String(identifier || '').trim().toLowerCase();
  if (!clean || !password) return null;

  const user = clean.includes('@')
    ? await findUserByEmail(clean)
    : (await findUserByUsername(clean)) || (await findUserByEmail(clean));

  if (!user) return null;
  const matches = await bcrypt.compare(password, user.passwordHash);
  return matches ? user : null;
}

export async function updateUser(userId, mutatorFn) {
  const db = requireDb();
  const ref = db.collection('users').doc(String(userId));
  const snap = await ref.get();
  if (!snap.exists) return null;
  const current = snap.data();
  const updated = mutatorFn(structuredClone(current)) || current;
  await ref.set(updated, { merge: true });
  return updated;
}

export async function createPasswordResetToken(email) {
  requireDb();
  const user = await findUserByEmail(email);
  if (!user) return null;

  const code = crypto.randomBytes(3).toString('hex').toUpperCase();
  const expiresAt = Date.now() + 15 * 60 * 1000;

  await updateUser(user.id, (draft) => {
    draft.resetToken = code;
    draft.resetTokenExpiresAt = expiresAt;
    return draft;
  });

  return { code, expiresAt };
}

export async function resetPasswordWithToken(email, token, newPassword) {
  requireDb();
  const user = await findUserByEmail(email);
  if (!user || !user.resetToken || !user.resetTokenExpiresAt) {
    const err = new Error('Invalid or expired reset code.');
    err.statusCode = 400;
    throw err;
  }
  if (
    user.resetToken !== String(token || '').trim().toUpperCase() ||
    Date.now() > user.resetTokenExpiresAt
  ) {
    const err = new Error('Invalid or expired reset code.');
    err.statusCode = 400;
    throw err;
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await updateUser(user.id, (draft) => {
    draft.passwordHash = passwordHash;
    draft.resetToken = null;
    draft.resetTokenExpiresAt = null;
    return draft;
  });

  return true;
}
