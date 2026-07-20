const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');
const FormData = require('form-data');

(async () => {
  try {
    const mb = parseInt(process.env.TEST_SIZE_MB || '100', 10);
    const demoPath = path.join(__dirname, 'demo_large.pdf');

    // Criar arquivo grande se não existir
    if (!fs.existsSync(demoPath) || fs.statSync(demoPath).size < mb * 1024 * 1024) {
      console.log(`Criando arquivo de teste de ${mb} MB em`, demoPath);
      const fd = fs.openSync(demoPath, 'w');
      try {
        const chunk = Buffer.alloc(1024 * 1024, '0'); // 1MB chunk
        for (let i = 0; i < mb; i++) {
          fs.writeSync(fd, chunk);
        }
      } finally {
        fs.closeSync(fd);
      }
      console.log('Arquivo de teste criado.');
    } else {
      console.log('Arquivo de teste já existe:', demoPath);
    }

    const backend = (process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3000}`).trim();
    // Autenticar
    const loginRes = await fetch(`${backend}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: process.env.TEST_ADMIN_USERNAME || '.\\admin', password: process.env.TEST_ADMIN_PASSWORD || 'it_nti1973' })
    });

    const loginData = await loginRes.json();
    if (!loginRes.ok) {
      console.error('Falha no login de teste:', loginRes.status, loginData);
      return;
    }

    const cookies = loginRes.headers.raw()['set-cookie'] || [];
    const cookieHeader = cookies.map(c => c.split(';')[0]).join('; ');

    const form = new FormData();
    form.append('pdf', fs.createReadStream(demoPath));
    form.append('nome', 'Teste Upload Grande');
    form.append('protocolo', 'TEST-LARGE-' + Date.now());
    form.append('data_entrada', new Date().toISOString().slice(0,10));
    form.append('municipio', 'Cidade X');
    form.append('assunto', 'Assunto teste grande');

    console.log('Enviando requisição de upload... isso pode demorar.');
    const res = await fetch(`${backend}/documentos/upload`, { method: 'POST', body: form, headers: Object.assign({}, form.getHeaders(), { Cookie: cookieHeader }) });
    const data = await res.json();
    console.log('Status', res.status);
    console.log(data);
    } catch (err) {
    console.error('Erro no upload test large:', err);
  }
})();
 