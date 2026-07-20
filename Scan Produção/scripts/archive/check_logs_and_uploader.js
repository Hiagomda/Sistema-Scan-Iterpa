const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');
const FormData = require('form-data');

(async () => {
  try {
    const backend = (process.env.BACKEND_URL || 'http://localhost:3000').trim();
    const demoPath = path.join(__dirname, '..', 'demo_check.pdf');
    if (!fs.existsSync(demoPath)) {
      fs.writeFileSync(demoPath, Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF'));
    }

    const loginRes = await fetch(`${backend}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: process.env.TEST_ADMIN_USERNAME || '.\\admin',
        password: process.env.TEST_ADMIN_PASSWORD || 'it_nti1973'
      })
    });
    const loginData = await loginRes.json();
    if (!loginRes.ok) {
      console.error('Login falhou:', loginRes.status, loginData);
      process.exit(1);
    }

    const cookies = loginRes.headers.raw()['set-cookie'] || [];
    const cookieHeader = cookies.map(c => c.split(';')[0]).join('; ');

    const form = new FormData();
    form.append('pdf', fs.createReadStream(demoPath));
    form.append('nome', 'Teste Log Uploader');
    form.append('protocolo', 'LOG-' + Date.now());
    form.append('data_entrada', new Date().toISOString().slice(0, 10));
    form.append('municipio', 'Cidade X');
    form.append('assunto', 'Teste de logs e uploader');

    const uploadRes = await fetch(`${backend}/documentos/upload`, {
      method: 'POST',
      body: form,
      headers: Object.assign({}, form.getHeaders(), { Cookie: cookieHeader })
    });
    const uploadData = await uploadRes.json();
    console.log('Upload status:', uploadRes.status);
    console.log('Uploaded_by retorno:', uploadData.documento && uploadData.documento.uploaded_by);

    const listRes = await fetch(`${backend}/documentos?pagina=1&limite=5`, {
      headers: { Cookie: cookieHeader }
    });
    const listData = await listRes.json();
    console.log('Lista status:', listRes.status);
    console.log('Primeiro uploaded_by na lista:', listData.documentos && listData.documentos[0] && listData.documentos[0].uploaded_by);

    const logsRes = await fetch(`${backend}/logs?limit=5`, {
      headers: { Cookie: cookieHeader }
    });
    const logsData = await logsRes.json();
    console.log('Logs status:', logsRes.status);
    console.log('Primeiro log:', logsData.logs && logsData.logs[0]);

    process.exit(0);
  } catch (error) {
    console.error('Erro check_logs_and_uploader:', error);
    process.exit(1);
  }
})();
