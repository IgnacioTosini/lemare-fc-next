import { expect, test, type Page } from "@playwright/test";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();
const runId = `${Date.now()}-${process.pid}`;
const playerName = `E2E Jugador ${runId}`;
const editedPlayerName = `${playerName} Editado`;
const opponentName = `E2E Rival ${runId}`;
const adminKey = process.env.ADMIN_ACCESS_KEY ?? process.env.ADMIN_SECRET_KEY;

function localDateTimeValue(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

async function login(page: Page, addressSuffix: number) {
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": `198.51.100.${addressSuffix}` });
  await page.goto("/admin");
  const keyInput = page.getByLabel("Clave de acceso");

  if (await keyInput.isVisible().catch(() => false)) {
    await keyInput.fill("clave-e2e-incorrecta");
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page.locator(".adminLogin p.error")).toContainText("no es válida");
    await keyInput.fill(adminKey ?? "");
    await page.getByRole("button", { name: "Ingresar" }).click();
  }

  await expect(page.getByRole("heading", { name: "Resumen", exact: true })).toBeVisible();
}

async function openAdminView(page: Page, name: "Plantel" | "Partidos") {
  await page.getByRole("navigation", { name: "Secciones de administración" })
    .getByRole("button", { name, exact: true })
    .click();
}

test.describe.serial("flujos administrativos", () => {
  test.skip(!adminKey, "Se necesita ADMIN_ACCESS_KEY o ADMIN_SECRET_KEY para ejecutar los E2E.");

  test.afterAll(async () => {
    await prisma.player.deleteMany({ where: { name: { startsWith: `E2E Jugador ${runId}` } } });
    await prisma.match.deleteMany({ where: { opponentName: { startsWith: `E2E Rival ${runId}` } } });
    await prisma.$disconnect();
  });

  test("crea, edita y elimina un integrante", async ({ page }) => {
    await login(page, 201);
    await openAdminView(page, "Plantel");
    await page.getByRole("button", { name: "Añadir integrante" }).click();

    const dialog = page.getByRole("dialog", { name: "Nuevo jugador o staff" });
    await dialog.getByLabel("Nombre completo").fill(playerName);
    await dialog.getByLabel("Número").fill("96");
    await dialog.getByLabel("Fecha de nacimiento").fill("2000-01-01");
    await dialog.getByLabel("País").fill("Argentina");
    await dialog.getByLabel("Altura").fill("1.81");
    await dialog.locator('select[name="position"]').selectOption("Defensor");
    await dialog.getByLabel("Descripción").fill("Registro temporal de prueba E2E.");
    await dialog.getByRole("button", { name: "Guardar cambios" }).click();

    await expect(dialog).toBeHidden();
    let row = page.locator("tbody tr").filter({ hasText: playerName });
    await expect(row).toBeVisible();

    await row.getByRole("button", { name: `Editar a ${playerName}` }).click();
    const editDialog = page.getByRole("dialog", { name: "Editar jugador o staff" });
    await editDialog.getByLabel("Nombre completo").fill(editedPlayerName);
    await editDialog.getByLabel("País").fill("Uruguay");
    await editDialog.getByRole("button", { name: "Guardar cambios" }).click();

    await expect(editDialog).toBeHidden();
    row = page.locator("tbody tr").filter({ hasText: editedPlayerName });
    await expect(row).toContainText("Uruguay");

    page.once("dialog", (confirmation) => confirmation.accept());
    await row.getByRole("button", { name: `Eliminar a ${editedPlayerName}` }).click();
    await expect(row).toHaveCount(0);
  });

  test("crea un partido, carga el resultado y lo refleja públicamente", async ({ page }) => {
    await login(page, 202);
    await openAdminView(page, "Partidos");
    await page.getByRole("button", { name: "Nuevo partido" }).click();

    const dialog = page.getByRole("dialog", { name: "Nuevo partido" });
    await dialog.getByLabel("Rival").fill(opponentName);
    await dialog.getByLabel("Fecha y hora").fill(localDateTimeValue(new Date(Date.now() + 45 * 24 * 60 * 60_000)));
    await dialog.getByLabel("Condición").selectOption("HOME");
    await dialog.getByRole("button", { name: "Guardar partido" }).click();

    await expect(dialog).toBeHidden();
    let row = page.locator("tbody tr").filter({ hasText: opponentName });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: `Editar partido contra ${opponentName}` }).click();

    const editDialog = page.getByRole("dialog", { name: "Editar partido" });
    await editDialog.getByLabel("Estado").selectOption("PLAYED");
    await editDialog.getByLabel("Lemare").fill("3");
    await editDialog.getByLabel("Rival").last().fill("1");
    await editDialog.getByRole("button", { name: "Guardar partido" }).click();
    await expect(editDialog).toBeHidden();

    row = page.locator("tbody tr").filter({ hasText: opponentName });
    await expect(row).toContainText("3 - 1");
    await page.goto("/partidos");
    await expect(page.getByText(opponentName, { exact: true }).first()).toBeVisible();

    await page.goto("/admin");
    await openAdminView(page, "Partidos");
    row = page.locator("tbody tr").filter({ hasText: opponentName });
    page.once("dialog", (confirmation) => confirmation.accept());
    await row.getByRole("button", { name: `Eliminar partido contra ${opponentName}` }).click();
    await expect(row).toHaveCount(0);
  });
});
