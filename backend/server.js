const express = require('express');
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;
const leadsFile = path.join(__dirname, 'data', 'leads.json');
const siteRoot = path.join(__dirname, '..');

app.use(express.json());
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
    return res.status(201).json({ success: true, emailResult });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to store lead.', details: error.message });
  }
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(siteRoot, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
