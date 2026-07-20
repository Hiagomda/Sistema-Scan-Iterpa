const fs = require('fs');
const fetch = require('node-fetch');
const FormData = require('form-data');

(async () => {
  try {
    // Create a tiny PDF if not exists
    const demoPath = 'c:\\Users\\hmaraujo\\Desktop\\Scan\\scripts\\demo.pdf';
    if (!fs.existsSync(demoPath)) {
      // Minimal PDF content (may not render but acceptable as binary)
      const pdf = Buffer.from('%PDF-1.4\n%âãÏÓ\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
      fs.writeFileSync(demoPath, pdf);
    }

    // Autenticar para obter cookie de sessão (JWT)
    const loginRes = await fetch('http://localhost:3000/auth/login', {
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
    form.append('pdf', fs.createReadStream('c:\\Users\\hmaraujo\\Desktop\\Scan\\scripts\\demo.pdf'));
    form.append('nome', 'Teste Upload');
    form.append('protocolo', 'TEST-' + Date.now());
    form.append('data_entrada', new Date().toISOString().slice(0,10));
    form.append('municipio', 'Cidade X');
    form.append('assunto', 'Assunto teste');

    const res = await fetch('http://localhost:3000/documentos/upload', { method: 'POST', body: form, headers: Object.assign({}, form.getHeaders(), { Cookie: cookieHeader }) });
    const data = await res.json();
    console.log('Status', res.status);
    console.log(data);
  } catch (err) {
    console.error('Erro no upload test:', err);
  }
})();
