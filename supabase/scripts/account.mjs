// Crea la cuenta del barbero o le cambia la contraseña, con la API de administración de Supabase.
// La app no tiene registro ni "olvidé mi contraseña": esto lo hace el administrador.
//
//   npm run account:create
//   npm run account:password
//
// Pregunta todo al ejecutarse. La clave secreta y la contraseña no se muestran ni se guardan.

import { createInterface } from 'node:readline';

const LOCAL_URL = 'http://127.0.0.1:54321';
const MIN_PASSWORD = 8;

let hidden = false;
const input = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
const lines = input[Symbol.asyncIterator]();
// Con hidden, la terminal no repite lo que se escribe.
const write = input._writeToOutput?.bind(input);
if (write) input._writeToOutput = (text) => hidden || write(text);

async function ask(question, { secret = false } = {}) {
  process.stdout.write(question);
  hidden = secret;
  const { value = '' } = await lines.next();
  hidden = false;
  if (secret) process.stdout.write('\n');
  return value.trim();
}

async function request(method, path, body) {
  const response = await fetch(`${url}/auth/v1/admin/${path}`, {
    method,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.msg ?? data.message ?? `Error ${response.status}`);
  return data;
}

async function askPassword() {
  const password = await ask(`Contraseña (mínimo ${MIN_PASSWORD} caracteres): `, { secret: true });
  if (password.length < MIN_PASSWORD) throw new Error('La contraseña es muy corta');
  if (password !== (await ask('Repite la contraseña: ', { secret: true }))) {
    throw new Error('Las contraseñas no coinciden');
  }
  return password;
}

async function create() {
  const email = await ask('Correo: ');
  const name = await ask('Nombre del barbero: ');
  const shopName = await ask('Nombre de la barbería: ');
  const password = await askPassword();
  await request('POST', 'users', {
    email,
    password,
    email_confirm: true,
    // La base crea el perfil con estos datos. Sin ellos, rechaza la cuenta.
    user_metadata: { name, shop_name: shopName },
  });
  console.log(`Cuenta creada: ${email}`);
}

async function changePassword() {
  const email = (await ask('Correo: ')).toLowerCase();
  const { users } = await request('GET', 'users?per_page=1000');
  const user = users.find((candidate) => candidate.email === email);
  if (!user) throw new Error('No hay ninguna cuenta con ese correo');
  await request('PUT', `users/${user.id}`, { password: await askPassword() });
  console.log(`Contraseña cambiada: ${email}`);
}

const action = { create, password: changePassword }[process.argv[2]];
let url;
let key;
try {
  if (!action) throw new Error('Usa: npm run account:create o npm run account:password');
  url = (await ask(`Dirección del proyecto [${LOCAL_URL}]: `)).replace(/\/+$/, '') || LOCAL_URL;
  key = await ask('Clave secreta (sb_secret_…): ', { secret: true });
  await action();
} catch (error) {
  console.error(`No se pudo: ${error.message}`);
  process.exitCode = 1;
} finally {
  input.close();
}
