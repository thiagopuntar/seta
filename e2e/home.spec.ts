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
  const athleteWeeks = new Map<string, { arrows_volume: number }>();
  await page.route("**/rest/v1/training_types**", (route) => route.fulfill({ json: [{ id: "training-type-technique", name: "Técnica" }, { id: "training-type-volume", name: "Volume" }] }));
  await page.route("**/rest/v1/training_sessions**", (route) => route.fulfill({ json: [] }));
  await page.route("**/rest/v1/athlete_weeks**", async (route) => {
    const requestUrl = new URL(route.request().url());
    const startDate = requestUrl.searchParams.get("start_date")?.replace(/^eq\./, "") ?? "";
    if (route.request().method() === "POST") {
      const body = route.request().postDataJSON() as { arrows_volume: number; start_date: string };
      athleteWeeks.set(body.start_date, { arrows_volume: body.arrows_volume });
      await route.fulfill({ status: 201, json: { ...body, id: `week-${body.start_date}` } });
      return;
    }
    const athleteWeek = athleteWeeks.get(startDate);
    await route.fulfill({ json: athleteWeek ? [athleteWeek] : [] });
  });
  await page.route("**/rest/v1/athletes**", async (route) => {
    if (route.request().method() === "POST") {
      const body = route.request().postDataJSON() as { name: string; comments: string };
      const created = { id: "athlete-new", ...body };
      athletes = [created, ...athletes];
      await route.fulfill({ status: 201, json: created });
      return;
    }
    const requestUrl = new URL(route.request().url());
    const athleteFilter = requestUrl.searchParams.get("id");
    const visibleAthletes = athleteFilter ? athletes.filter((athlete) => athlete.id === athleteFilter.replace(/^eq\./, "")) : athletes;
    await route.fulfill({ json: visibleAthletes });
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

test("gerencia tipos de treino pelo menu do avatar", async ({ page }) => {
  let types = [{ id: "type-1", name: "Técnica", comments: "Fundamentos" }];
  await page.route("**/rest/v1/training_types**", async (route) => {
    const method = route.request().method();
    const url = new URL(route.request().url());
    if (method === "POST") {
      const body = route.request().postDataJSON() as { name: string; comments: string };
      const item = { id: "type-2", ...body }; types.push(item);
      await route.fulfill({ status: 201, json: item }); return;
    }
    if (method === "PATCH") {
      const id = url.searchParams.get("id")?.replace("eq.", "");
      const body = route.request().postDataJSON() as { name: string; comments: string };
      types = types.map((item) => item.id === id ? { ...item, ...body } : item);
      await route.fulfill({ status: 200, json: types.find((item) => item.id === id) }); return;
    }
    if (method === "DELETE") {
      const id = url.searchParams.get("id")?.replace("eq.", ""); types = types.filter((item) => item.id !== id);
      await route.fulfill({ status: 204 }); return;
    }
    await route.fulfill({ json: types });
  });
  await signIn(page);
  await page.getByRole("button", { name: "Abrir menu da conta" }).click();
  await page.getByRole("link", { name: "Tipos de treino" }).click();
  await expect(page.getByText("Técnica")).toBeVisible();
  await page.getByLabel("Nome", { exact: true }).fill("Preparação física");
  await page.getByRole("button", { name: "Adicionar tipo" }).click();
  await expect(page.getByText("Preparação física")).toBeVisible();
  await page.getByRole("button", { name: "Editar" }).first().click();
  await page.getByLabel("Nome", { exact: true }).fill("Técnica avançada");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText("Técnica avançada")).toBeVisible();
  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: "Excluir" }).last().click();
  await expect(page.getByText("Preparação física")).toHaveCount(0);
});


test("abre os detalhes do atleta e permite iniciar um treino", async ({ page }) => {
  await signIn(page);
  await page.getByRole("link", { name: "Abrir detalhes de Mariana Costa" }).click();
  await expect(page.locator(".week-label")).toHaveText(/^\d{2} [A-Z][a-z]{2} a \d{2} [A-Z][a-z]{2}$/);
  const mondayHeading = page.getByRole("heading", { name: /^Seg \d{2}/ });
  await expect(mondayHeading).toBeVisible();
  await expect(mondayHeading).toHaveCSS("position", "sticky");
  await expect(mondayHeading).toHaveCSS("top", "66px");
  await expect(page.getByRole("heading", { name: /^Sáb \d{2}/ })).toBeVisible();
  const displayedWeek = await page.locator(".week-label").textContent();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await expect(page.getByRole("button", { name: "Definir meta semanal de flechas" })).toHaveText(/1\.000 flechas/);
  await page.getByRole("button", { name: "Definir meta semanal de flechas" }).click();
  const volumeInput = page.getByRole("spinbutton", { name: "Volume semanal" });
  await expect(volumeInput).toBeFocused();
  await expect(volumeInput).toHaveValue("1000");
  const goalModal = page.getByRole("dialog");
  await expect(goalModal).toHaveCSS("animation-name", "modal-sheet-in");
  await expect.poll(async () => {
    const box = await goalModal.boundingBox();
    return box ? Math.round(box.y + box.height) : null;
  }).toBe(844);
  await page.getByRole("button", { name: "Aumentar 10 flechas" }).click();
  await page.getByRole("button", { name: "Aumentar 10 flechas" }).click();
  await page.getByRole("button", { name: "Diminuir 10 flechas" }).click();
  await expect(volumeInput).toHaveValue("1010");
  await page.getByRole("button", { name: "Salvar meta" }).click();
  await expect(page.getByRole("button", { name: "Definir meta semanal de flechas" })).toHaveText(/1\.010 flechas/);
  await expect(page.getByRole("navigation", { name: "Navegação entre semanas" })).toHaveCSS("position", "fixed");
  await page.getByRole("button", { name: "Próxima semana" }).click();
  await expect(page.locator(".week-label")).not.toHaveText(displayedWeek ?? "");
  await expect(page.getByRole("button", { name: "Definir meta semanal de flechas" })).toHaveText(/1\.000 flechas/);
  const nextWeek = await page.locator(".week-label").textContent();
  await page.getByRole("button", { name: "Semana anterior" }).click();
  await expect(page.locator(".week-label")).toHaveText(displayedWeek ?? "");
  await page.locator(".week-days").evaluate((element) => {
    element.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1, pointerType: "touch", clientX: 320, clientY: 400 }));
    element.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1, pointerType: "touch", clientX: 120, clientY: 405 }));
  });
  await expect(page.locator(".week-label")).not.toHaveText(displayedWeek ?? "");
  await page.getByRole("button", { name: "Semana anterior" }).click();
  await expect(page.locator(".week-label")).toHaveText(displayedWeek ?? "");
  expect(nextWeek).not.toBe(displayedWeek);
  await expect(page.getByRole("button", { name: "Nenhum treino definido" }).first()).toBeVisible();

  await page.getByRole("button", { name: "Nenhum treino definido" }).first().click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Adicionar treinamento" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Técnica/ })).toBeVisible();
  await page.getByRole("button", { name: "Fechar" }).click();
  await page.getByRole("button", { name: /^Adicionar treino da manhã de Seg \d{2}$/ }).click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Adicionar treinamento" })).toBeVisible();
});

test("exclui um treino planejado da agenda", async ({ page }) => {
  const trainingDate = await page.evaluate(() => {
    const monday = new Date();
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    return [monday.getFullYear(), String(monday.getMonth() + 1).padStart(2, "0"), String(monday.getDate()).padStart(2, "0")].join("-");
  });
  let sessionExists = true;
  await page.route("**/rest/v1/training_sessions**", async (route) => {
    if (route.request().method() === "DELETE") {
      sessionExists = false;
      await route.fulfill({ status: 204, body: "" });
      return;
    }
    await route.fulfill({ json: sessionExists ? [{ id: "training-session-1", athlete_id: "athlete-1", training_type_id: "training-type-technique", training_date: trainingDate, period: "morning", planned_arrows: 120, completed_arrows: null, training_types: { name: "Técnica" } }] : [] });
  });

  await signIn(page);
  await page.getByRole("link", { name: "Abrir detalhes de Mariana Costa" }).click();
  await expect(page.getByRole("button", { name: "Técnica 120 planejadas" })).toBeVisible();
  await page.getByRole("button", { name: "Excluir treino Técnica" }).click();
  await expect(page.getByRole("button", { name: "Nenhum treino definido" }).first()).toBeVisible();
  expect(sessionExists).toBe(false);
});

test("mantém o treino na agenda e informa falha ao excluir", async ({ page }) => {
  const trainingDate = await page.evaluate(() => {
    const monday = new Date();
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    return [monday.getFullYear(), String(monday.getMonth() + 1).padStart(2, "0"), String(monday.getDate()).padStart(2, "0")].join("-");
  });
  await page.route("**/rest/v1/training_sessions**", async (route) => {
    if (route.request().method() === "DELETE") {
      await route.fulfill({ status: 500, json: { message: "Falha simulada" } });
      return;
    }
    await route.fulfill({ json: [{ id: "training-session-1", athlete_id: "athlete-1", training_type_id: "training-type-technique", training_date: trainingDate, period: "morning", planned_arrows: 120, completed_arrows: null, training_types: { name: "Técnica" } }] });
  });

  await signIn(page);
  await page.getByRole("link", { name: "Abrir detalhes de Mariana Costa" }).click();
  await page.getByRole("button", { name: "Excluir treino Técnica" }).click();
  await expect(page.locator(".training-page-error[role='alert']")).toHaveText("Não foi possível excluir o treino. Tente novamente.");
  await expect(page.getByRole("button", { name: "Técnica 120 planejadas" })).toBeVisible();
});

test("mantém uma meta independente para cada semana", async ({ page }) => {
  await signIn(page);
  await page.getByRole("link", { name: "Abrir detalhes de Mariana Costa" }).click();
  const goalButton = page.getByRole("button", { name: "Definir meta semanal de flechas" });
  await expect(goalButton).toHaveText(/1\.000 flechas/);

  await goalButton.click();
  await page.getByRole("spinbutton", { name: "Volume semanal" }).fill("850");
  await page.getByRole("button", { name: "Salvar meta" }).click();
  await expect(goalButton).toHaveText(/850 flechas/);

  await page.getByRole("button", { name: "Próxima semana" }).click();
  await expect(goalButton).toHaveText(/1\.000 flechas/);
  await page.getByRole("button", { name: "Semana anterior" }).click();
  await expect(goalButton).toHaveText(/850 flechas/);
});

test("informa quando não consegue salvar a meta semanal", async ({ page }) => {
  await signIn(page);
  await page.getByRole("link", { name: "Abrir detalhes de Mariana Costa" }).click();
  await page.getByRole("button", { name: "Definir meta semanal de flechas" }).click();
  await page.route("**/rest/v1/athlete_weeks**", (route) => route.fulfill({
    status: 500,
    json: { message: "Falha simulada" },
  }));
  await page.getByRole("button", { name: "Salvar meta" }).click();
  await expect(page.locator(".form-error[role='alert']")).toHaveText("Não foi possível salvar a meta. Tente novamente.");
  await expect(page.getByRole("dialog")).toBeVisible();
});
