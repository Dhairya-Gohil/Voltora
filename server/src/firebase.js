import dotenv from 'dotenv';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rootEnv = path.resolve(__dirname, '..', '..', '.env');
const serverEnv = path.resolve(__dirname, '..', '.env');
if (fs.existsSync(rootEnv)) dotenv.config({ path: rootEnv });
if (fs.existsSync(serverEnv)) dotenv.config({ path: serverEnv });

let firestoreDb = null;

function findServiceAccountFile() {
  const dirs = [
    path.resolve(__dirname, '..', '..'),
    path.resolve(__dirname, '..'),
    process.cwd(),
  ];

  for (const dir of dirs) {
    try {
      if (!fs.existsSync(dir)) continue;
      const directPath = path.join(dir, 'firebase-service-account.json');
      if (fs.existsSync(directPath)) return directPath;
      const sdkFile = fs
        .readdirSync(dir)
        .find((f) => f.endsWith('.json') && f.includes('firebase-adminsdk'));
      if (sdkFile) return path.join(dir, sdkFile);
    } catch {
      // Ignore unreadable directories
    }
  }

  return null;
}

function isPlaceholder(val) {
  if (!val) return true;
  return (
    val.includes('your-firebase-project-id') ||
    val.includes('YOUR_PRIVATE_KEY_HERE') ||
    val.includes('xxxxx')
  );
}

function getServiceAccountCredential() {
  // 1. Best for Vercel / Cloud hosting (supports raw JSON, quoted JSON, or base64-encoded JSON)
  if (
    process.env.FIREBASE_SERVICE_ACCOUNT &&
    !process.env.FIREBASE_SERVICE_ACCOUNT.includes('...')
  ) {
    try {
      let raw = process.env.FIREBASE_SERVICE_ACCOUNT.trim();
      // Strip accidental outer single or double quotes
      if (
        (raw.startsWith("'") && raw.endsWith("'")) ||
        (raw.startsWith('"') && raw.endsWith('"'))
      ) {
        raw = raw.slice(1, -1).trim();
      }
      // Support base64-encoded service account JSON
      if (!raw.startsWith('{')) {
        raw = Buffer.from(raw, 'base64').toString('utf-8').trim();
      }
      const parsed = JSON.parse(raw);
      if (parsed.private_key && typeof parsed.private_key === 'string') {
        parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
      }
      if (parsed.privateKey && typeof parsed.privateKey === 'string') {
        parsed.privateKey = parsed.privateKey.replace(/\\n/g, '\n');
      }
      return parsed;
    } catch (err) {
      console.error('Invalid FIREBASE_SERVICE_ACCOUNT:', err.message);
    }
  }

  // 2. Local downloaded JSON key file
  const filePath = findServiceAccountFile();
  if (filePath) {
    try {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    } catch (err) {
      console.error('Error reading Firebase service account file:', err.message);
    }
  }

  // 3. Individual env vars fallback
  if (
    !isPlaceholder(process.env.FIREBASE_PROJECT_ID) &&
    !isPlaceholder(process.env.FIREBASE_CLIENT_EMAIL) &&
    !isPlaceholder(process.env.FIREBASE_PRIVATE_KEY)
  ) {
    return {
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    };
  }

  return null;
}

export function isFirebaseConfigured() {
  return Boolean(getServiceAccountCredential());
}

export function getFirebaseStatus() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT || '';
  const trimmed = raw.trim();
  let parseError = null;
  if (trimmed && !trimmed.includes('...')) {
    try {
      let candidate = trimmed;
      if (
        (candidate.startsWith("'") && candidate.endsWith("'")) ||
        (candidate.startsWith('"') && candidate.endsWith('"'))
      ) {
        candidate = candidate.slice(1, -1).trim();
      }
      if (!candidate.startsWith('{')) {
        candidate = Buffer.from(candidate, 'base64').toString('utf-8').trim();
      }
      const parsed = JSON.parse(candidate);
      return {
        configured: Boolean(
          (parsed.project_id || parsed.projectId) &&
            (parsed.client_email || parsed.clientEmail) &&
            (parsed.private_key || parsed.privateKey)
        ),
        source: 'FIREBASE_SERVICE_ACCOUNT',
        hasEnvVar: true,
        envLength: trimmed.length,
        hasProjectId: Boolean(parsed.project_id || parsed.projectId),
        hasClientEmail: Boolean(parsed.client_email || parsed.clientEmail),
        hasPrivateKey: Boolean(parsed.private_key || parsed.privateKey),
        parseError: null,
      };
    } catch (err) {
      parseError = err.message;
    }
  }

  return {
    configured: Boolean(getServiceAccountCredential()),
    source: findServiceAccountFile()
      ? 'file'
      : !isPlaceholder(process.env.FIREBASE_PROJECT_ID) &&
          !isPlaceholder(process.env.FIREBASE_CLIENT_EMAIL) &&
          !isPlaceholder(process.env.FIREBASE_PRIVATE_KEY)
        ? 'individual_env_vars'
        : 'none',
    hasEnvVar: Boolean(trimmed),
    envLength: trimmed.length,
    startsWithBrace: trimmed.startsWith('{'),
    parseError,
  };
}

export function getDb() {
  if (firestoreDb) return firestoreDb;
  const serviceAccount = getServiceAccountCredential();
  if (!serviceAccount) return null;

  if (getApps().length === 0) {
    initializeApp({ credential: cert(serviceAccount) });
    console.log(
      `Firebase Firestore connected (project: ${serviceAccount.project_id || serviceAccount.projectId})`
    );
  }

  firestoreDb = getFirestore();
  return firestoreDb;
}
