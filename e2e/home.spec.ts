import { expect, test } from "@playwright/test";

test("exibe a lista de atletas em português", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Minha equipe" })).toBeVisible();
  await expect(page.getByText("Mariana Costa")).toBeVisible();
  await expect(page.getByRole("button", { name: "Adicionar atleta" })).toBeVisible();
});

test("filtra nomes em tempo real usando expressão regular sem diferenciar maiúsculas", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("searchbox", { name: "Buscar atletas por nome" });
  await search.fill("^maria|RAFA");
  await expect(page.getByText("Mariana Costa")).toBeVisible();
  await expect(page.getByText("Rafael Nogueira")).toBeVisible();
  await expect(page.getByText("Beatriz Almeida")).toHaveCount(0);
});

test("cadastra um atleta com nome e comentários", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Adicionar atleta" }).click();
  await page.getByLabel("Nome", { exact: true }).fill("Joana Silva");
  await page.getByLabel(/Comentários/).fill("Treina aos sábados");
  await page.getByRole("button", { name: "Salvar atleta" }).click();
  await expect(page.getByText("Joana Silva")).toBeVisible();
  await expect(page.getByText("Treina aos sábados")).toBeVisible();
});
