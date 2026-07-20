const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');
const FormData = require('form-data');

(async () => {
  try {
    const backend = (process.env.BACKEND_URL || 'http://localhost:3000').trim();
    const mb = parseInt(process.env.TEST_SIZE_MB || '26', 10);
    const demoPath = path.join(__dirname, 'demo_verify_large.pdf');

    if (!fs.existsSync(demoPath) || fs.statSync(demoPath).size < mb * 1024 * 1024) {
      const fd = fs.openSync(demoPath, 'w');
      try {
        const chunk = Buffer.alloc(1024 * 1024, '1');
        for (let i = 0; i < mb; i++) fs.writeSync(fd, chunk);
      } finally {
        fs.closeSync(fd);
      }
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
    form.append('nome', 'Teste Verify Upload');
    form.append('protocolo', 'VERIFY-' + Date.now());
    form.append('data_entrada', new Date().toISOString().slice(0, 10));
    form.append('municipio', 'Cidade X');
    form.append('assunto', 'Teste de visualizacao');

    const upRes = await fetch(`${backend}/documentos/upload`, {
      method: 'POST',
      body: form,
      headers: Object.assign({}, form.getHeaders(), { Cookie: cookieHeader })
    });

    const upData = await upRes.json();
    console.log('Upload status:', upRes.status);
    if (!upRes.ok) {
      console.log('Upload body:', upData);
      process.exit(1);
    }

    const docId = upData.documento && upData.documento.id;
    if (!docId) {
      console.error('Sem id do documento no retorno de upload:', upData);
      process.exit(1);
    }

    const viewRes = await fetch(`${backend}/documentos/${docId}/visualizar`, {
      headers: { Cookie: cookieHeader }
    });

    console.log('Visualizar status:', viewRes.status);
    console.log('Visualizar content-type:', viewRes.headers.get('content-type'));

    if (!viewRes.ok) {
      const body = await viewRes.text();
      console.log('Visualizar body:', body);
      process.exit(1);
    }

    console.log('OK: upload grande + visualizar funcionando.');
    process.exit(0);
  } catch (err) {
    console.error('Erro verify_upload_and_open:', err);
    process.exit(1);
  }
})();
