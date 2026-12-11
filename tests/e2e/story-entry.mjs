export async function atStoryHarbour(page) {
  if ((await page.locator('[data-desktop-menu]').count()) > 0) return true;
  const code = await page.locator('[data-flight-code]').innerText();
  return code.includes('IG1-H-');
}
