import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { authenticate } from './src/authMiddleware.js';
import { getFirebaseStatus } from './src/firebase.js';
import {
  authenticateUser,
  createPasswordResetToken,
  createUser,
  generateToken,
  getDbMode,
  resetPasswordWithToken,
  sanitizeUser,
  updateUser,
} from './src/userManager.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json({ limit: '5mb' }));

function parseChargeDateTime(dateStr, timeStr) {
  if (!dateStr) return NaN;
  const timePart =
    timeStr && /^\d{1,2}:\d{2}$/.test(timeStr) ? timeStr.padStart(5, '0') : '00:00';
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hours, minutes] = timePart.split(':').map(Number);
  if (!year || !month || !day || Number.isNaN(hours) || Number.isNaN(minutes)) {
    return NaN;
  }
  return Date.UTC(year, month - 1, day, hours, minutes);
}

function formatDuration(ms) {
  if (typeof ms !== 'number' || Number.isNaN(ms) || ms < 0) return null;
  const totalHours = Math.floor(ms / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return {
    days,
    hours,
    ms,
    label: `${days} Days ${hours} Hours`,
  };
}

const ALLOWED_DEVICE_TYPES = new Set([
  'buds',
  'watch',
  'neckband',
  'headphones',
  'speaker',
  'other',
]);

function normalizeDeviceType(val) {
  const clean = typeof val === 'string' ? val.trim().toLowerCase() : 'buds';
  return ALLOWED_DEVICE_TYPES.has(clean) ? clean : 'buds';
}

function enrichDevice(device) {
  const charges = Array.isArray(device.charges) ? device.charges : [];
  const sorted = [...charges].sort((a, b) => {
    const ta = parseChargeDateTime(a.date, a.time);
    const tb = parseChargeDateTime(b.date, b.time);
    if (Number.isNaN(ta) && Number.isNaN(tb)) return a.id - b.id;
    if (Number.isNaN(ta)) return 1;
    if (Number.isNaN(tb)) return -1;
    return ta - tb;
  });

  const durationsMs = [];
  const enrichedCharges = sorted.map((charge, idx) => {
    const currentTs = parseChargeDateTime(charge.date, charge.time);
    const nextCharge = sorted[idx + 1];
    const nextTs = nextCharge
      ? parseChargeDateTime(nextCharge.date, nextCharge.time)
      : NaN;
    let durability = null;
    if (!Number.isNaN(currentTs) && !Number.isNaN(nextTs) && nextTs >= currentTs) {
      const diff = nextTs - currentTs;
      durationsMs.push(diff);
      durability = formatDuration(diff);
    }
    return {
      ...charge,
      srNo: idx + 1,
      durability,
    };
  });

  const avgMs =
    durationsMs.length > 0
      ? durationsMs.reduce((sum, val) => sum + val, 0) / durationsMs.length
      : null;

  return {
    id: device.id,
    type: normalizeDeviceType(device.type),
    name: device.name,
    purchaseDate: device.purchaseDate,
    image: device.image,
    createdAt: device.createdAt,
    chargeCount: enrichedCharges.length,
    averageDurability: formatDuration(avgMs),
    charges: enrichedCharges,
  };
}

function clampPercent(val) {
  if (val === '' || val === null || val === undefined) return null;
  const num = Number(val);
  if (Number.isNaN(num) || num < 0 || num > 100) return null;
  return Math.round(num);
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    dbMode: getDbMode(),
    firebase: getFirebaseStatus(),
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

// ========================
// Auth Routes (Public)
// ========================

app.post('/api/auth/register', async (req, res) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const username =
      typeof req.body?.username === 'string' ? req.body.username.trim() : '';

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ error: 'Name, email, and password are required.' });
    }
    if (!email.includes('@')) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: 'Password must be at least 6 characters long.' });
    }

    const user = await createUser({ name, username, email, password });
    const token = generateToken(user);

    return res.status(201).json({
      token,
      user: sanitizeUser(user),
      dbMode: getDbMode(),
    });
  } catch (err) {
    return res
      .status(err.statusCode || 500)
      .json({ error: err.message || 'Could not create account.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const identifier =
      typeof req.body?.identifier === 'string'
        ? req.body.identifier.trim()
        : typeof req.body?.email === 'string'
          ? req.body.email.trim()
          : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      return res
        .status(400)
        .json({ error: 'Email/username and password are required.' });
    }

    const user = await authenticateUser(identifier, password);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email/username or password.' });
    }

    const token = generateToken(user);
    return res.json({
      token,
      user: sanitizeUser(user),
      dbMode: getDbMode(),
    });
  } catch (err) {
    return res
      .status(err.statusCode || 500)
      .json({ error: err.message || 'Could not sign in right now.' });
  }
});

app.get('/api/auth/me', authenticate, (req, res) => {
  return res.json({
    user: sanitizeUser(req.user),
    dbMode: getDbMode(),
  });
});

app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    if (!email) {
      return res.status(400).json({ error: 'Please enter your email address.' });
    }
    const result = await createPasswordResetToken(email);
    if (!result) {
      return res.status(404).json({ error: 'No account found with that email.' });
    }
    return res.json({
      message: 'Reset code generated (valid for 15 minutes).',
      resetCode: result.code,
    });
  } catch (err) {
    return res
      .status(err.statusCode || 500)
      .json({ error: err.message || 'Could not generate reset code.' });
  }
});

app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!email || !token || !newPassword) {
      return res
        .status(400)
        .json({ error: 'Email, reset code, and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res
        .status(400)
        .json({ error: 'New password must be at least 6 characters long.' });
    }

    await resetPasswordWithToken(email, token, newPassword);
    return res.json({ message: 'Password updated successfully. You can log in now.' });
  } catch (err) {
    return res
      .status(err.statusCode || 500)
      .json({ error: err.message || 'Could not reset password.' });
  }
});

// =======================================
// Device & Charge Routes (User-Private)
// =======================================

app.get('/api/devices', authenticate, (req, res) => {
  const userDevices = Array.isArray(req.user.devices) ? req.user.devices : [];
  res.json(userDevices.map(enrichDevice));
});

app.get('/api/devices/:id', authenticate, (req, res) => {
  const id = Number(req.params.id);
  const userDevices = Array.isArray(req.user.devices) ? req.user.devices : [];
  const device = userDevices.find((d) => d.id === id);
  if (!device) return res.status(404).json({ error: 'Device not found.' });
  return res.json(enrichDevice(device));
});

app.post('/api/devices', authenticate, async (req, res) => {
  try {
    const type = normalizeDeviceType(req.body?.type);
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const purchaseDate =
      typeof req.body?.purchaseDate === 'string' ? req.body.purchaseDate.trim() : '';
    const image = typeof req.body?.image === 'string' ? req.body.image.trim() : '';

    if (!name) {
      return res.status(400).json({ error: 'Device name is required.' });
    }
    if (!purchaseDate) {
      return res.status(400).json({ error: 'Purchase date is required.' });
    }

    let createdDevice = null;
    await updateUser(req.user.id, (draft) => {
      if (!Array.isArray(draft.devices)) draft.devices = [];
      const nextId = draft.nextDeviceId || 1;
      createdDevice = {
        id: nextId,
        type,
        name,
        purchaseDate,
        image,
        createdAt: new Date().toISOString(),
        charges: [],
      };
      draft.nextDeviceId = nextId + 1;
      draft.devices.push(createdDevice);
      return draft;
    });

    return res.status(201).json(enrichDevice(createdDevice));
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not save device.' });
  }
});

app.patch('/api/devices/:id', authenticate, async (req, res) => {
  try {
    const id = Number(req.params.id);
    let updatedDevice = null;
    let validationError = null;

    await updateUser(req.user.id, (draft) => {
      const devices = Array.isArray(draft.devices) ? draft.devices : [];
      const device = devices.find((d) => d.id === id);
      if (!device) return draft;

      if (typeof req.body?.type === 'string') {
        device.type = normalizeDeviceType(req.body.type);
      }
      if (typeof req.body?.name === 'string') {
        const trimmed = req.body.name.trim();
        if (!trimmed) {
          validationError = 'Device name cannot be empty.';
          return draft;
        }
        device.name = trimmed;
      }
      if (typeof req.body?.purchaseDate === 'string') {
        const trimmed = req.body.purchaseDate.trim();
        if (!trimmed) {
          validationError = 'Purchase date cannot be empty.';
          return draft;
        }
        device.purchaseDate = trimmed;
      }
      if (typeof req.body?.image === 'string') {
        device.image = req.body.image.trim();
      }
      updatedDevice = device;
      return draft;
    });

    if (validationError) return res.status(400).json({ error: validationError });
    if (!updatedDevice) return res.status(404).json({ error: 'Device not found.' });
    return res.json(enrichDevice(updatedDevice));
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not update device.' });
  }
});

app.delete('/api/devices/:id', authenticate, async (req, res) => {
  try {
    const id = Number(req.params.id);
    let deleted = false;

    await updateUser(req.user.id, (draft) => {
      const devices = Array.isArray(draft.devices) ? draft.devices : [];
      const index = devices.findIndex((d) => d.id === id);
      if (index !== -1) {
        devices.splice(index, 1);
        deleted = true;
      }
      return draft;
    });

    if (!deleted) return res.status(404).json({ error: 'Device not found.' });
    return res.json({ deleted: true, id });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not delete device.' });
  }
});

app.post('/api/devices/:id/charges', authenticate, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const date = typeof req.body?.date === 'string' ? req.body.date.trim() : '';
    const time = typeof req.body?.time === 'string' ? req.body.time.trim() : '';
    const battery = clampPercent(req.body?.battery);
    const caseBattery = clampPercent(req.body?.caseBattery);
    const leftBattery = clampPercent(req.body?.leftBattery);
    const rightBattery = clampPercent(req.body?.rightBattery);

    let updatedDevice = null;
    let validationError = null;

    await updateUser(req.user.id, (draft) => {
      const devices = Array.isArray(draft.devices) ? draft.devices : [];
      const device = devices.find((d) => d.id === id);
      if (!device) return draft;

      const isBuds = normalizeDeviceType(device.type) === 'buds';
      const missing = [];
      if (!date) missing.push('Date');
      if (!time) missing.push('Time');

      if (isBuds) {
        if (caseBattery === null) missing.push('C % (Case)');
        if (leftBattery === null) missing.push('L % (Left)');
        if (rightBattery === null) missing.push('R % (Right)');
      } else if (battery === null) {
        missing.push('Battery %');
      }

      if (missing.length > 0) {
        validationError = `All fields are required. Missing: ${missing.join(', ')}.`;
        return draft;
      }

      if (!Array.isArray(device.charges)) device.charges = [];
      const nextChargeId = draft.nextChargeId || 1;
      device.charges.push(
        isBuds
          ? {
              id: nextChargeId,
              date,
              time,
              caseBattery,
              leftBattery,
              rightBattery,
            }
          : {
              id: nextChargeId,
              date,
              time,
              battery,
            }
      );
      draft.nextChargeId = nextChargeId + 1;
      updatedDevice = device;
      return draft;
    });

    if (validationError) return res.status(400).json({ error: validationError });
    if (!updatedDevice) return res.status(404).json({ error: 'Device not found.' });
    return res.status(201).json(enrichDevice(updatedDevice));
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not add charge entry.' });
  }
});

app.patch('/api/devices/:id/charges/:chargeId', authenticate, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const chargeId = Number(req.params.chargeId);
    let updatedDevice = null;
    let notFoundType = null;
    let validationError = null;

    await updateUser(req.user.id, (draft) => {
      const devices = Array.isArray(draft.devices) ? draft.devices : [];
      const device = devices.find((d) => d.id === id);
      if (!device) {
        notFoundType = 'Device';
        return draft;
      }
      const charges = Array.isArray(device.charges) ? device.charges : [];
      const charge = charges.find((c) => c.id === chargeId);
      if (!charge) {
        notFoundType = 'Charge entry';
        return draft;
      }

      const isBuds = normalizeDeviceType(device.type) === 'buds';
      const date =
        'date' in (req.body || {})
          ? typeof req.body.date === 'string'
            ? req.body.date.trim()
            : ''
          : charge.date;
      const time =
        'time' in (req.body || {})
          ? typeof req.body.time === 'string'
            ? req.body.time.trim()
            : ''
          : charge.time;

      const missing = [];
      if (!date) missing.push('Date');
      if (!time) missing.push('Time');

      if (isBuds) {
        const caseBattery =
          'caseBattery' in (req.body || {})
            ? clampPercent(req.body.caseBattery)
            : charge.caseBattery;
        const leftBattery =
          'leftBattery' in (req.body || {})
            ? clampPercent(req.body.leftBattery)
            : charge.leftBattery;
        const rightBattery =
          'rightBattery' in (req.body || {})
            ? clampPercent(req.body.rightBattery)
            : charge.rightBattery;

        if (caseBattery === null) missing.push('C % (Case)');
        if (leftBattery === null) missing.push('L % (Left)');
        if (rightBattery === null) missing.push('R % (Right)');

        if (missing.length > 0) {
          validationError = `All fields are required. Missing: ${missing.join(', ')}.`;
          return draft;
        }

        charge.date = date;
        charge.time = time;
        charge.caseBattery = caseBattery;
        charge.leftBattery = leftBattery;
        charge.rightBattery = rightBattery;
      } else {
        const battery =
          'battery' in (req.body || {})
            ? clampPercent(req.body.battery)
            : charge.battery;

        if (battery === null) missing.push('Battery %');

        if (missing.length > 0) {
          validationError = `All fields are required. Missing: ${missing.join(', ')}.`;
          return draft;
        }

        charge.date = date;
        charge.time = time;
        charge.battery = battery;
      }

      updatedDevice = device;
      return draft;
    });

    if (notFoundType) return res.status(404).json({ error: `${notFoundType} not found.` });
    if (validationError) return res.status(400).json({ error: validationError });
    return res.json(enrichDevice(updatedDevice));
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not update charge entry.' });
  }
});

app.delete('/api/devices/:id/charges/:chargeId', authenticate, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const chargeId = Number(req.params.chargeId);
    let updatedDevice = null;
    let notFoundType = null;

    await updateUser(req.user.id, (draft) => {
      const devices = Array.isArray(draft.devices) ? draft.devices : [];
      const device = devices.find((d) => d.id === id);
      if (!device) {
        notFoundType = 'Device';
        return draft;
      }
      const charges = Array.isArray(device.charges) ? device.charges : [];
      const index = charges.findIndex((c) => c.id === chargeId);
      if (index === -1) {
        notFoundType = 'Charge entry';
        return draft;
      }
      charges.splice(index, 1);
      updatedDevice = device;
      return draft;
    });

    if (notFoundType) return res.status(404).json({ error: `${notFoundType} not found.` });
    return res.json(enrichDevice(updatedDevice));
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Could not delete charge entry.' });
  }
});

// Serve built frontend in production (when running as a standalone Node server)
const clientDistPath = path.resolve(__dirname, '../client/dist');
if (!process.env.VERCEL && fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT} (dbMode: ${getDbMode()})`);
  });
}

export default app;
