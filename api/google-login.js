const { OAuth2Client } = require('google-auth-library');

const google = new OAuth2Client();
const adminEmail = 'ss.pocket.world@gmail.com';

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (req.method === 'GET') return res.json({ clientId: clientId || null });
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).end();
  }
  if (!clientId) return res.status(503).end();

  const token = req.body?.credential;
  if (typeof token !== 'string' || token.length > 8192) return res.status(400).end();

  try {
    const ticket = await google.verifyIdToken({ idToken: token, audience: clientId });
    const profile = ticket.getPayload();
    if (!profile?.email_verified || !profile.email) return res.status(401).end();

    const email = profile.email.toLowerCase();
    return res.json({
      email,
      name: profile.name || email,
      developer: email === adminEmail,
      expiresAt: profile.exp * 1000,
    });
  } catch {
    return res.status(401).end();
  }
};
