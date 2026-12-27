import { expect, test, type Page } from "@playwright/test";

const userId = "87f0f8e1-e262-43ac-99d0-29f6c97fd808";
const user = {
  id: userId,
  aud: "authenticated",
  role: "authenticated",
  email: "arco@seta.test",
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: {},
  identities: [],
  created_at: "2026-01-01T00:00:00.000Z",
  is_anonymous: false,
};
const accessToken = `eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.${Buffer.from(JSON.stringify({ sub: userId, role: "authenticated", exp: 4_102_444_800 })).toString("base64url")}.`;
const session = { access_token: accessToken, refresh_token: "test-refresh-token", token_type: "bearer", expires_in: 3_600, expires_at: 4_102_444_800, user };
const originalAthletes = [
  { id: "athlete-1", name: "Mariana Costa", comments: "Treino de recurvo na quarta-feira." },
  { id: "athlete-2", name: "Rafael Nogueira", comments: "" },
  { id: "athlete-3", name: "Beatriz Almeida", comments: "Confirmar presença na próxima etapa." },
  { id: "athlete-4", name: "Lucas Ferreira", comments: "" },
];

async function mockSupabase(page: Page) {
  let athletes = [...originalAthletes];
  const authResponse = { ...session, user };
  await page.route("**/auth/v1/token?grant_type=password", (route) => route.fulfill({ json: authResponse }));
  await page.route("**/auth/v1/signup", (route) => route.fulfill({ json: authResponse }));
  await page.route("**/rest/v1/athletes**", async (route) => {
    if (route.request().method() === "POST") {
      const body = route.request().postDataJSON() as { name: string; comments: string };
      const created = { id: "athlete-new", ...body };
      athletes = [created, ...athletes];
      await route.fulfill({ status: 201, json: created });
      return;
    }
    await route.fulfill({ json: athletes });
  });
}

async function signIn(page: Page) {
  await page.goto("/");
  await page.getByLabel("E-mail").fill("arco@seta.test");
  await page.getByLabel("Senha").fill("senha-teste");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Minha equipe" })).toBeVisible();
}

test.beforeEach(async ({ page }) => mockSupabase(page));

test("solicita autenticação por e-mail e não exibe cadastro", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Minha equipe" })).toBeVisible();
  await expect(page.getByLabel("E-mail")).toBeVisible();
  await expect(page.getByRole("button", { name: /cadastre-se|criar conta/i })).toHaveCount(0);
  await expect(page.getByText("Mariana Costa")).toHaveCount(0);
});

test("explica quando o provedor de e-mail está desativado", async ({ page }) => {
  await page.route("**/auth/v1/token?grant_type=password", (route) => route.fulfill({
    status: 422,
    json: { error_code: "email_provider_disabled", msg: "Email provider is disabled" },
  }));
  await page.goto("/");
  await page.getByLabel("E-mail").fill("arco@seta.test");
  await page.getByLabel("Senha").fill("senha-teste");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.locator("p.form-error")).toHaveText(/ativar o provedor Email/);
});

test("exibe a lista de atletas após entrar", async ({ page }) => {
  await signIn(page);
  await expect(page.getByText("Mariana Costa")).toBeVisible();
  await expect(page.getByRole("button", { name: "Adicionar atleta" })).toBeVisible();
});

test("filtra nomes em tempo real usando expressão regular sem diferenciar maiúsculas", async ({ page }) => {
  await signIn(page);
  const search = page.getByRole("searchbox", { name: "Buscar atletas por nome" });
  await search.fill("^maria|RAFA");
  await expect(page.getByText("Mariana Costa")).toBeVisible();
  await expect(page.getByText("Rafael Nogueira")).toBeVisible();
  await expect(page.getByText("Beatriz Almeida")).toHaveCount(0);
});

test("cadastra um atleta com nome e comentários", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "Adicionar atleta" }).click();
  await page.getByLabel("Nome", { exact: true }).fill("Joana Silva");
  await page.getByLabel(/Comentários/).fill("Treina aos sábados");
  await page.getByRole("button", { name: "Salvar atleta" }).click();
  await expect(page.getByText("Joana Silva")).toBeVisible();
  await expect(page.getByText("Treina aos sábados")).toBeVisible();
});
