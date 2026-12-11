import assert from 'node:assert/strict';

export async function playWindPost(page, press) {
  const root = page.locator('.wind-post');
  const action = (name) => press(root.locator('[data-wind="' + name + '"]'));
  const check = async (position, delivered) => {
    assert.equal(await root.getAttribute('data-column'), String(position));
    assert.equal(await root.getAttribute('data-delivered'), String(delivered));
    assert.equal(await root.locator('[data-flying="true"]').count(), delivered);
  };
  await check(1, 0);
  await action('drop');
  await check(1, 0);
  await action('drift');
  await action('drift');
  await check(0, 0);
  await action('up');
  await action('drift');
  await action('drift');
  await check(2, 0);
  await action('drop');
  await check(2, 1);
  await action('down');
  await action('drift');
  await action('drift');
  await action('drop');
  await check(0, 2);
  await action('up');
  await action('drift');
  await action('drop');
  await check(1, 3);
}
