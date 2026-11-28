const admin = require('firebase-admin');
module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Método no permitido.'});}
  try{
    const h=req.headers.authorization||'',idToken=h.startsWith('Bearer ')?h.slice(7):'';
    if(!idToken)return res.status(401).json({error:'Inicia sesión de nuevo en el panel.'});
    const serviceJson=process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if(!serviceJson)return res.status(500).json({error:'Falta FIREBASE_SERVICE_ACCOUNT_JSON en Vercel.'});
    if(!admin.apps.length)admin.initializeApp({credential:admin.credential.cert(JSON.parse(serviceJson))});
    await admin.auth().verifyIdToken(idToken);
    const owner=process.env.GITHUB_OWNER,repo=process.env.GITHUB_REPO,githubToken=process.env.GITHUB_TOKEN;
    if(!owner||!repo||!githubToken)return res.status(500).json({error:'Configura GITHUB_OWNER, GITHUB_REPO y GITHUB_TOKEN en Vercel.'});
    const version=String(req.query.version||'').trim().replace(/^v/i,''),filename=String(req.query.filename||'EmmanuelOptimizer_Setup.exe').trim(),notes=String(req.query.notes||'').slice(0,10000);
    if(!/^[0-9A-Za-z][0-9A-Za-z._+-]{0,30}$/.test(version))return res.status(400).json({error:'La versión no es válida.'});
    if(!/^[A-Za-z0-9._-]{1,120}\.(exe|msi|zip)$/i.test(filename))return res.status(400).json({error:'Nombre de archivo no válido.'});
    const chunks=[];let total=0;
    for await(const chunk of req){total+=chunk.length;if(total>4*1024*1024)return res.status(413).json({error:'El archivo supera el límite de 4 MB de esta función de Vercel.'});chunks.push(chunk);}
    const file=Buffer.concat(chunks);if(!file.length)return res.status(400).json({error:'No se recibió ningún archivo.'});
    const base=`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
    const headers={Authorization:`Bearer ${githubToken}`,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'Emmanuel-Optimizer-Publisher'};
    const tag=`v${version}`;let rr=await fetch(`${base}/releases/tags/${encodeURIComponent(tag)}`,{headers}),release;
    if(rr.ok)release=await rr.json();
    else if(rr.status===404){rr=await fetch(`${base}/releases`,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({tag_name:tag,name:`Emmanuel Optimizer ${tag}`,body:notes||`Instalador ${tag}`,draft:false,prerelease:false})});const d=await rr.json();if(!rr.ok)return res.status(rr.status).json({error:d.message||'GitHub no pudo crear el Release.'});release=d;}
    else{const d=await rr.json().catch(()=>({}));return res.status(rr.status).json({error:d.message||'No se pudo consultar GitHub.'});}
    const old=(release.assets||[]).find(a=>a.name===filename);
    if(old){const del=await fetch(`${base}/releases/assets/${old.id}`,{method:'DELETE',headers});if(!del.ok)return res.status(502).json({error:'No se pudo reemplazar el instalador anterior.'});}
    const uploadUrl=`https://uploads.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/releases/${release.id}/assets?name=${encodeURIComponent(filename)}`;
    const upload=await fetch(uploadUrl,{method:'POST',headers:{...headers,'Content-Type':'application/octet-stream'},body:file}),asset=await upload.json().catch(()=>({}));
    if(!upload.ok)return res.status(upload.status).json({error:asset.message||'GitHub rechazó el archivo.'});
    return res.status(200).json({url:asset.browser_download_url,fileName:asset.name,releaseUrl:release.html_url});
  }catch(error){console.error('publish-release error:',error);return res.status(500).json({error:'Error interno. Revisa las variables de Vercel y los permisos de GitHub.'});}
};

module.exports.config = { api: { bodyParser: false } };
