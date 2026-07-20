const fs = require('fs');
const fetch = require('node-fetch');
const FormData = require('form-data');

(async () => {
  try {
    const demoPath = 'c:\\Users\\hmaraujo\\Desktop\\Scan\\scripts\\demo.pdf';
    if (!fs.existsSync(demoPath)) {
      const pdf = Buffer.from('%PDF-1.4\n%âãÏÓ\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
      fs.writeFileSync(demoPath, pdf);
    }

    const username = '.\\admin'; // JS string with single backslash
    const password = 'it_nti1973';

    const loginRes = await fetch('http://localhost:3000/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const loginData = await loginRes.json();
    console.log('login status', loginRes.status, loginData);
    if (!loginRes.ok) {
      console.error('Falha no login de teste');
      return;
    }

    const cookies = loginRes.headers.raw()['set-cookie'] || [];
    const cookieHeader = cookies.map(c => c.split(';')[0]).join('; ');

    const form = new FormData();
    form.append('pdf', fs.createReadStream(demoPath));
    form.append('nome', 'Teste Upload Fixed');
    form.append('protocolo', 'TEST-FIX-' + Date.now());
    form.append('data_entrada', new Date().toISOString().slice(0,10));
    form.append('municipio', 'Cidade X');
    form.append('assunto', 'Assunto teste fixed');

    const res = await fetch('http://localhost:3000/documentos/upload', { method: 'POST', body: form, headers: Object.assign({}, form.getHeaders(), { Cookie: cookieHeader }) });
    const data = await res.json();
    console.log('upload status', res.status, data);
  } catch (err) {
    console.error('Erro no upload test fixed:', err);
  }
})();
