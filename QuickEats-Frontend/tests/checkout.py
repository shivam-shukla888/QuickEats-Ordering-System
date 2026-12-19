from playwright.sync_api import sync_playwright
import uuid, os
with sync_playwright() as driver:
    b = driver.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), headless=True, args=['--no-sandbox'])
    for width in [1440, 360]:
        p = b.new_page(viewport={'width': width, 'height': 850})
        p.set_default_timeout(12000)
        errors = []
        p.on('pageerror', lambda error: errors.append(str(error)))
        p.route('**/*', lambda route: route.continue_() if route.request.url.startswith(('http://localhost:', 'http://127.0.0.1:', 'data:')) else route.abort())
        try:
            p.goto('http://localhost:5173/')
            p.locator('.kitchen').first.wait_for()
            assert p.locator('.kitchen').count() == 12
            p.get_by_label('Dish budget').select_option('99')
            for price in p.locator('.special b').all_inner_texts():
                assert int(price.removeprefix('₹')) <= 99
            p.get_by_label('Dish budget').select_option('')
            p.get_by_label('Search dishes and restaurants').fill('onion uttapam')
            p.locator('.kitchen').first.click()
            p.locator('article').first.wait_for()
            assert p.locator('article h3').first.inner_text() == 'Onion Uttapam'
            assert p.locator('article').count() == 8
            p.locator('.menu > a').click()
            p.get_by_label('Search dishes and restaurants').fill('biryani')
            assert p.locator('.kitchen').count() == 1
            p.get_by_label('Clear search').click()
            p.locator('.kitchen').first.click()
            p.get_by_text('Add', exact=True).first.click()
            p.locator('.step button').last.click()
            p.locator('.step button').first.click()
            # Simulate a returning customer with the previous menu price.
            p.evaluate('''() => {
                const cart = JSON.parse(localStorage.getItem("quickeats_cart"));
                cart[0].price = 14.99;
                localStorage.setItem("quickeats_cart", JSON.stringify(cart));
            }''')
            p.reload()
            p.get_by_label('Open cart', exact=True).click()
            p.get_by_text('Prices changed. Update cart to ₹357.45').click()
            p.get_by_placeholder('Try WELCOME50 or QUICKEATS').fill('WELCOME50')
            p.get_by_text('Apply', exact=True).click()
            p.get_by_text('Sign in to checkout • ₹257.45').click()
            p.locator('a[href*="/register?redirect=cart"]').click()
            p.locator('#register-name').fill('Demo Shopper')
            email = uuid.uuid4().hex + '@example.invalid'
            password = uuid.uuid4().hex
            p.locator('#register-email').fill(email)
            p.locator('#register-password').fill(password)
            p.get_by_text('Create Account', exact=True).click()
            p.get_by_text('Select Payment Method • ₹257.45').click()
            if width == 1440:
                p.get_by_text('UPI simulator').click()
            p.get_by_text('Place demo order · ₹257.45').click()
            p.wait_for_url('**/track')
            p.get_by_text('Butter Chicken', exact=True).first.wait_for()
            p.goto('http://localhost:5173/orders/history')
            p.get_by_text('1 × Butter Chicken').first.wait_for()
            p.get_by_label('Sign out').click()
            p.locator('#login-email').fill(email.upper())
            p.locator('#login-password').fill('invalid-test')
            p.locator('.auth .action').click()
            p.get_by_role('alert').wait_for()
            p.locator('#login-password').fill(password)
            p.locator('.auth .action').click()
            p.get_by_label('Orders', exact=True).wait_for()
            p.reload()
            p.get_by_label('Orders', exact=True).click()
            p.get_by_text('1 × Butter Chicken').first.wait_for()
            assert p.evaluate('document.documentElement.scrollWidth') == width
            assert not errors, errors
            print('PASS', width, p.evaluate('document.documentElement.scrollWidth'), flush=True)
        except Exception:
            print(width, p.url, p.locator('body').inner_text()[:900], flush=True)
            raise
        p.close()
    b.close()
