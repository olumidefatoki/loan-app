import { expect, test } from '@playwright/test'

test('staff sign in validates the password before calling the API', async ({ page }) => {
  await page.goto('/staff/login')
  await expect(page.getByRole('heading', { name: 'Staff sign in' })).toBeVisible()
  await page.getByLabel('Email or phone number').fill('ada@example.com')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText('Enter your password')).toBeVisible()
})
