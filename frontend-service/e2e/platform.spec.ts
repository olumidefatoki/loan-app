import { expect, test } from '@playwright/test'

const viewports = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
]

test('an unknown address shows the not found page', async ({ page }) => {
  await page.goto('/not-a-lending-page')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
})

test('a direct staff address asks an anonymous visitor to sign in', async ({ page }) => {
  await page.goto('/staff/customers')
  await expect(page.getByRole('heading', { name: 'Staff sign in' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Staff sign in' })).toBeVisible()
})

for (const viewport of viewports) {
  test(`staff sign in stays usable on ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height })
    await page.goto('/staff/login')
    await expect(page.getByRole('heading', { name: 'Staff sign in' })).toBeVisible()
    const email = page.getByRole('textbox', { name: 'Email or phone number' })
    const password = page.getByRole('textbox', { name: 'Password' })
    await expect(email).toBeVisible()
    await expect(password).toBeVisible()
    await email.fill('ada@example.com')
    await password.fill('secret-password')
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
  })
}
