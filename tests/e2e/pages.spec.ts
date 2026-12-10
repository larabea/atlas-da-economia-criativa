import { expect, test } from "@playwright/test";

const ROTAS = [
  ["inicio", ""], ["territorial", "territorial"], ["municipio", "municipio/3304557"], ["estrutura", "estrutura"], ["trabalho", "trabalho"],
  ["industria", "industria"], ["dinamicas", "dinamicas"], ["rio-de-janeiro", "rio-de-janeiro"], ["governanca", "governanca"],
  ["financiamento", "financiamento"], ["inovacao", "inovacao"], ["consumo", "consumo"], ["resiliencia", "resiliencia"],
  ["laboratorio", "laboratorio"], ["indicadores", "indicadores"], ["relatorios", "relatorios"], ["dados", "dados"],
  ["metodologia", "metodologia"], ["sobre", "sobre"],
] as const;

for (const [nome, rota] of ROTAS) {
  test(`página ${nome} carrega sem erros e sem estouro horizontal`, async ({ page }, info) => {
    const erros: string[] = [];
    page.on("pageerror", (e) => erros.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") erros.push(m.text()); });
    await page.goto(`#/${rota}`);
    await expect(page.locator("h1").first()).toBeVisible({ timeout: 20_000 });
    await page.waitForLoadState("networkidle");
    await expect(page.locator(".loading")).toHaveCount(0, { timeout: 20_000 });
    await expect(page.locator(".err")).toHaveCount(0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, "rolagem horizontal da página").toBeLessThanOrEqual(1);
    if (process.env.SCREENSHOTS) await page.waitForTimeout(4000);
    if (process.env.SCREENSHOTS) await page.screenshot({ path: `test-results/shots/${info.project.name}/${nome}.png`, fullPage: false });
    expect(erros).toEqual([]);
  });
}

test("rota inexistente mostra página 404", async ({ page }) => {
  await page.goto("#/nao-existe");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/não encontrada/i);
});

test("navegação por teclado alcança o conteúdo principal", async ({ page }) => {
  await page.goto("#/");
  await page.keyboard.press("Tab");
  const foco = await page.evaluate(() => document.activeElement?.textContent ?? "");
  expect(foco.length).toBeGreaterThan(0);
});

test("mapa municipal desenha a malha (WebGL)", async ({ page }) => {
  await page.goto("#/");
  const canvas = page.locator("canvas.maplibregl-canvas").first();
  await expect(canvas).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(3000);
  // Um canvas vazio (cor única) comprime para poucos KB em PNG; a malha de 5.570 municípios não.
  const png = await canvas.screenshot();
  expect(png.length).toBeGreaterThan(20_000);
});

test("filtros ficam na URL", async ({ page }) => {
  await page.goto("#/territorial?indicador=icic");
  await expect(page.locator("select").first()).toBeVisible();
  expect(page.url()).toContain("indicador=icic");
});

test("link de salto leva o foco ao conteúdo sem trocar a rota", async ({ page }) => {
  await page.goto("#/estrutura");
  await expect(page.locator("h1").first()).toBeVisible({ timeout: 20_000 });
  await page.locator("body").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  expect(page.url()).toContain("#/estrutura");
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("conteudo");
});
