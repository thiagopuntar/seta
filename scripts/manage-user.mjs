import { randomInt } from "node:crypto";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline/promises";
import { createClient } from "@supabase/supabase-js";

process.loadEnvFile(fileURLToPath(new URL("../.env.local", import.meta.url)));

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error("Execute este comando em um terminal interativo para exibir a senha uma única vez.");
  process.exit(2);
}

const supabaseUrl = process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
if (!supabaseUrl || !secretKey) {
  console.error("Adicione SUPABASE_URL e SUPABASE_SECRET_KEY ao arquivo .env.local.");
  process.exit(2);
}

const terminal = createInterface({ input: process.stdin, output: process.stdout });
const emailInput = await terminal.question("E-mail usado como identificador: ");
const email = emailInput.trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  terminal.close();
  console.error("Informe um e-mail válido.");
  process.exit(2);
}

function generatePassword(length = 24) {
  const pools = [
    "ABCDEFGHJKLMNPQRSTUVWXYZ",
    "abcdefghijkmnopqrstuvwxyz",
    "23456789",
    "!@#$%^&*()-_=+[]{}:,.?",
  ];
  const allCharacters = pools.join("");
  const characters = pools.map((pool) => pool[randomInt(pool.length)]);
  while (characters.length < length) characters.push(allCharacters[randomInt(allCharacters.length)]);
  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1);
    [characters[index], characters[swapIndex]] = [characters[swapIndex], characters[index]];
  }
  return characters.join("");
}

const supabase = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
});

async function listUsers() {
  const users = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    users.push(...data.users);
    if (data.users.length < 1000) return users;
  }
}

function maskPhone(phone) {
  return `${"•".repeat(Math.max(0, phone.length - 4))}${phone.slice(-4)}`;
}

try {
  const users = await listUsers();
  let existingUser = users.find((user) => user.email?.toLowerCase() === email);

  if (!existingUser) {
    const phoneOnlyUsers = users.filter((user) => !user.email && user.phone);
    if (phoneOnlyUsers.length > 1) {
      terminal.close();
      console.error("Há várias contas antigas somente com telefone. Nenhuma foi alterada; faça a conversão da conta correta manualmente.");
      process.exit(1);
    }
    if (phoneOnlyUsers.length === 1) {
      const oldUser = phoneOnlyUsers[0];
      const answer = await terminal.question(`Converter a conta antiga ${maskPhone(oldUser.phone)} para este e-mail e preservar os atletas? [s/N] `);
      if (answer.trim().toLocaleLowerCase("pt-BR") === "s") existingUser = oldUser;
    }
  }
  terminal.close();

  const password = generatePassword();
  let action;
  if (existingUser) {
    const { error } = await supabase.auth.admin.updateUserById(existingUser.id, {
      email,
      email_confirm: true,
      password,
    });
    if (error) throw error;
    action = "Conta atualizada e e-mail confirmado sem envio de mensagem";
  } else {
    const { error } = await supabase.auth.admin.createUser({
      email,
      email_confirm: true,
      password,
    });
    if (error) throw error;
    action = "Conta criada e e-mail confirmado sem envio de mensagem";
  }

  console.log(`${action}. Anote esta senha agora; ela não foi salva em arquivo.`);
  console.log(password);
} catch (error) {
  terminal.close();
  console.error("Não foi possível criar a conta ou redefinir a senha.");
  if (error && typeof error === "object" && "status" in error) console.error(`Supabase Auth retornou status ${error.status}.`);
  process.exitCode = 1;
}
