const admin = require('firebase-admin');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método no permitido.' });
  }

  let phase = 'inicio';
  try {
    phase = 'validar sesión';
    const authorization = req.headers.authorization || '';
    const idToken = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
    if (!idToken) return res.status(401).json({ error: 'Inicia sesión de nuevo en el panel.' });

    const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (!adminEmail) return res.status(500).json({ error: 'Falta ADMIN_EMAIL en Vercel.' });

    phase = 'inicializar Firebase Admin';
    const serviceJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!serviceJson) return res.status(500).json({ error: 'Falta FIREBASE_SERVICE_ACCOUNT_JSON en Vercel.' });
    if (!admin.apps.length) {
      let serviceAccount;
      try { serviceAccount = JSON.parse(serviceJson); }
      catch { return res.status(500).json({ error: 'FIREBASE_SERVICE_ACCOUNT_JSON no es un JSON válido.' }); }
      if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
        return res.status(500).json({ error: 'La cuenta de servicio de Firebase no contiene project_id, client_email o private_key.' });
      }
      admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
    }

    phase = 'verificar token de Firebase';
    let decoded;
    try { decoded = await admin.auth().verifyIdToken(idToken, true); }
    catch (e) { console.error('[publish-release] verifyIdToken:', e?.code || e?.name || 'auth_error'); return res.status(401).json({ error: 'La sesión no es válida o caducó. Cierra sesión y vuelve a entrar.' }); }
    if ((decoded.email || '').trim().toLowerCase() !== adminEmail || decoded.email_verified !== true) {
      return res.status(403).json({ error: 'No tienes permiso para publicar. Usa el correo administrador verificado.' });
    }

    phase = 'validar configuración de GitHub';
    const owner = (process.env.GITHUB_OWNER || '').trim();
    const repo = (process.env.GITHUB_REPO || '').trim();
    const githubToken = (process.env.GITHUB_TOKEN || '').trim();
    if (!owner || !repo || !githubToken) return res.status(500).json({ error: 'Faltan GITHUB_OWNER, GITHUB_REPO o GITHUB_TOKEN en Vercel.' });

    phase = 'validar archivo y versión';
    const version = String(req.query.version || '').trim().replace(/^v/i, '');
    const filename = String(req.query.filename || 'EmmanuelOptimizer_Setup.exe').trim();
    const notes = String(req.query.notes || '').slice(0, 10000);
    if (!/^[0-9A-Za-z][0-9A-Za-z._+-]{0,30}$/.test(version)) return res.status(400).json({ error: 'La versión no es válida.' });
    if (!/^[A-Za-z0-9._-]{1,120}\.(exe|msi|zip)$/i.test(filename)) return res.status(400).json({ error: 'Nombre de archivo no válido.' });
    const contentType = String(req.headers['content-type'] || '').toLowerCase();
    if (contentType && contentType !== 'application/octet-stream') return res.status(415).json({ error: 'Tipo de archivo no permitido.' });

    phase = 'recibir instalador';
    const chunks = [];
    let total = 0;
    for await (const chunk of req) {
      total += chunk.length;
      if (total > 4 * 1024 * 1024) return res.status(413).json({ error: 'El archivo supera el límite de 4 MB. Usa un enlace externo para archivos mayores.' });
      chunks.push(chunk);
    }
    const file = Buffer.concat(chunks);
    if (!file.length) return res.status(400).json({ error: 'No se recibió ningún archivo.' });

    const base = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
    const headers = {
      Authorization: `Bearer ${githubToken}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'Emmanuel-Optimizer-Publisher'
    };
    const tag = `v${version}`;

    phase = 'consultar GitHub Release';
    let response = await fetch(`${base}/releases/tags/${encodeURIComponent(tag)}`, { headers });
    let release;
    if (response.ok) {
      release = await response.json();
    } else if (response.status === 404) {
      phase = 'crear GitHub Release';
      response = await fetch(`${base}/releases`, {
        method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ tag_name: tag, name: `Emmanuel Optimizer ${tag}`, body: notes || `Instalador ${tag}`, draft: false, prerelease: false })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) return res.status(response.status).json({ error: `GitHub: ${data.message || 'No pudo crear el Release.'}` });
      release = data;
    } else {
      const data = await response.json().catch(() => ({}));
      return res.status(response.status).json({ error: `GitHub: ${data.message || 'No se pudo consultar el Release.'}` });
    }

    const previousAsset = (release.assets || []).find(asset => asset.name === filename);
    if (previousAsset) {
      phase = 'eliminar instalador anterior de GitHub';
      const deletion = await fetch(`${base}/releases/assets/${previousAsset.id}`, { method: 'DELETE', headers });
      if (!deletion.ok) {
        const data = await deletion.json().catch(() => ({}));
        return res.status(502).json({ error: `GitHub: ${data.message || 'No se pudo reemplazar el instalador anterior.'}` });
      }
    }

    phase = 'subir instalador a GitHub';
    const uploadUrl = `https://uploads.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/releases/${release.id}/assets?name=${encodeURIComponent(filename)}`;
    const upload = await fetch(uploadUrl, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/octet-stream' }, body: file });
    const asset = await upload.json().catch(() => ({}));
    if (!upload.ok) return res.status(upload.status).json({ error: `GitHub: ${asset.message || 'Rechazó el instalador.'}` });

    return res.status(200).json({ url: asset.browser_download_url, fileName: asset.name, releaseUrl: release.html_url });
  } catch (error) {
    const code = typeof error?.code === 'string' ? error.code : '';
    const message = typeof error?.message === 'string' ? error.message.replace(/[\r\n]+/g, ' ').slice(0, 220) : 'Error desconocido';
    console.error('[publish-release] fallo', { phase, name: error?.name || 'Error', code, message });
    return res.status(500).json({ error: `Falló la etapa «${phase}». ${message}${code ? ` (código: ${code})` : ''}` });
  }
};

module.exports.config = { api: { bodyParser: false } };
