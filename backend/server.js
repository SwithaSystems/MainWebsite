const express = require('express');
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const idx = line.indexOf('=');
    if (idx === -1) continue;

    const key = line.slice(0, idx).trim();
    let value = line.slice(idx + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(path.join(__dirname, '.env'));

const app = express();
const PORT = process.env.PORT || 3000;
const leadsFile = path.join(__dirname, 'data', 'leads.json');
const siteRoot = path.join(__dirname, '..');

app.use(express.json());

app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowedOrigins = new Set([
    'http://127.0.0.1:5500',
    'http://localhost:5500',
    'http://127.0.0.1:3000',
    'http://localhost:3000'
  ]);

  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.static(siteRoot));

function ensureLeadsFile() {
  if (!fs.existsSync(leadsFile)) {
    fs.mkdirSync(path.dirname(leadsFile), { recursive: true });
    fs.writeFileSync(leadsFile, '[]', 'utf8');
  }
}

function createMailer() {
  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_SECURE,
    SMTP_USER,
    SMTP_PASS,
    SMTP_FROM,
    CONTACT_EMAIL
  } = process.env;

  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !SMTP_FROM || !CONTACT_EMAIL) {
    return null;
  }

  const placeholderValues = new Set([
    'smtp.yourprovider.com',
    'your_smtp_username',
    'your_smtp_password'
  ]);

  if (placeholderValues.has(SMTP_HOST) || placeholderValues.has(SMTP_USER) || placeholderValues.has(SMTP_PASS)) {
    return null;
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: String(SMTP_SECURE).toLowerCase() === 'true',
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    }
  });
}

async function sendLeadEmails(lead) {
  const transporter = createMailer();
  if (!transporter) return { sent: false, reason: 'SMTP not configured' };

  const notifyEmail = process.env.CONTACT_EMAIL;
  const from = process.env.SMTP_FROM;
  const teamName = process.env.CONTACT_TEAM_NAME || 'Switha Systems';
  const contactEmail = process.env.CONTACT_EMAIL || notifyEmail;
  const contactPhone = process.env.CONTACT_PHONE || '+44 7459 186603';

  const summaryBlock = lead.querySummary ? `\nQuery Summary: ${lead.querySummary}` : '';

  await transporter.sendMail({
    from,
    to: notifyEmail,
    subject: `New website lead: ${lead.name}`,
    text: `You have a new client query from the chatbot.\n\nName: ${lead.name}\nEmail: ${lead.email}\nPhone: ${lead.phone}\nSector: ${lead.sector || 'Not selected'}${summaryBlock}\nSource: ${lead.source}\nCreated At: ${lead.createdAt}`
  });

  await transporter.sendMail({
    from,
    to: lead.email,
    subject: `We received your query - ${teamName}`,
    text: `Hi ${lead.name},\n\nThanks for contacting ${teamName}. We received your query and our team will reach out shortly.\n\nYour details:\n- Sector: ${lead.sector || 'Not selected'}\n- Phone: ${lead.phone}${lead.querySummary ? `\n- Query: ${lead.querySummary}` : ''}\n\nIf needed, reply to this email (${contactEmail}) or call us at ${contactPhone}.\n\nBest regards,\n${teamName} Team`
  });

  return { sent: true };
}

async function sendTranscriptEmail(chatSession) {
  const transporter = createMailer();
  if (!transporter) return { sent: false, reason: 'SMTP not configured' };

  const to = process.env.CHAT_TRANSCRIPT_EMAIL || 'dev@swithasystems.com';
  const from = process.env.SMTP_FROM;

  const transcriptLines = Array.isArray(chatSession.transcript)
    ? chatSession.transcript.map((item, index) => {
        const at = item?.at || 'unknown-time';
        const role = item?.role || 'unknown-role';
        const type = item?.type || 'event';
        const content = item?.content || '';
        return `${index + 1}. [${at}] ${role}/${type}: ${content}`;
      })
    : [];

  const body = [
    'Previous chatbot session captured.',
    '',
    `Session ID: ${chatSession.sessionId || 'unknown-session'}`,
    `Reason: ${chatSession.reason || 'unknown-reason'}`,
    `Sent At: ${chatSession.sentAt || new Date().toISOString()}`,
    `Source: ${chatSession.source || 'website-chat-widget'}`,
    `Current Step: ${chatSession.currentStep || 'unknown'}`,
    `Sector: ${chatSession.sector || 'Not selected'}`,
    `Query Summary: ${chatSession.querySummary || 'Not provided'}`,
    '',
    'Lead Details:',
    `Name: ${chatSession?.lead?.name || 'Not provided'}`,
    `Email: ${chatSession?.lead?.email || 'Not provided'}`,
    `Phone: ${chatSession?.lead?.phone || 'Not provided'}`,
    '',
    'Transcript:',
    transcriptLines.length ? transcriptLines.join('\n') : 'No transcript items found.'
  ].join('\n');

  await transporter.sendMail({
    from,
    to,
    subject: `Chat transcript: ${chatSession.sessionId || 'unknown-session'}`,
    text: body
  });

  return { sent: true };
}

app.post('/api/lead', async (req, res) => {
  const { name, email, phone, sector, source, createdAt, querySummary } = req.body || {};

  if (!name || !email || !phone) {
    return res.status(400).json({ error: 'Name, email, and phone are required.' });
  }

  ensureLeadsFile();

  const lead = { name, email, phone, sector, source, createdAt, querySummary };

  try {
    const data = JSON.parse(fs.readFileSync(leadsFile, 'utf8'));
    data.push(lead);
    fs.writeFileSync(leadsFile, JSON.stringify(data, null, 2), 'utf8');

    const emailResult = await sendLeadEmails(lead);
    if (!emailResult.sent) {
      return res.status(503).json({ error: 'Lead saved, but email not sent.', emailResult });
    }
    return res.status(201).json({ success: true, emailResult });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to store lead.', details: error.message });
  }
});

app.post('/api/chat-transcript', async (req, res) => {
  const { sessionId, transcript } = req.body || {};

  if (!sessionId || !Array.isArray(transcript) || !transcript.length) {
    return res.status(400).json({ error: 'sessionId and non-empty transcript are required.' });
  }

  try {
    const emailResult = await sendTranscriptEmail(req.body);
    if (!emailResult.sent) {
      return res.status(503).json({ error: 'Transcript received, but email not sent.', emailResult });
    }
    return res.status(201).json({ success: true, emailResult });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to send chat transcript.', details: error.message });
  }
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(siteRoot, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  if (!createMailer()) {
    console.warn('Email is disabled: set real SMTP_* values in backend/.env');
  }
});
