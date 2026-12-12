"""Run with Python Playwright against a local production build served by server.mjs."""
import asyncio
import os
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:" + os.getenv("PORT", "4511")
PINS = {
    "minnesota-deaf-iftar-wilder-foundation-2024": "Deaf Iftar Celebration",
    "sayed-jamaluddin-mosque-plaque-ramadan-936-ah": "Saptagram mosque",
    "mildura-turkish-mosque-iftar": "Mildura",
    "tashkent-ramadan-caroling-children": "Ramazon",
    "pakistan-independence-27-ramadan-1947-karachi": "Pakistan",
}


async def respond(route):
    url = route.request.url
    if not url.startswith(BASE + "/"):
        await asyncio.sleep(0.35)
        return await route.abort()
    if "/api/" in url:
        if "guides" in url:
            return await route.fulfill(body="[]", content_type="application/json")
        if "cards" not in url and "causes" not in url:
            return await route.fulfill(status=401, json={"error": "Signed out"})
        causes = "causes" in url
        await asyncio.sleep(0.65 if causes else 0.15)
        return await route.fulfill(json={"configured": True, "campaigns": []} if causes else {"cards": [], "total": 0})
    await route.continue_()


async def check(browser, width, prefix):
    context = await browser.new_context(viewport={"width": width, "height": 820},
                                        is_mobile=width < 800, has_touch=width < 800)
    page = await context.new_page()
    await page.route("**/*", respond)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    for pin, title in PINS.items():
        await page.goto(f"{BASE}{prefix}/map?pin={pin}", wait_until="domcontentloaded")
        await page.locator(".leaflet-marker-icon").first.wait_for(state="attached", timeout=45000)
        await page.wait_for_timeout(1500)
        popup = page.locator(".leaflet-popup")
        if not await popup.is_visible() or title not in await popup.inner_text():
            errors.append(pin)
            continue
        bounds = await popup.bounding_box()
        canvas = await page.locator(".map-canvas").bounding_box()
        if not bounds or not canvas or any(
            bounds[axis] < max(0, canvas[axis]) - 1 or
            bounds[axis] + bounds[size] > min(limit, canvas[axis] + canvas[size]) + 1
            for axis, size, limit in (("x", "width", width), ("y", "height", 820))
        ):
            errors.append("popup outside viewport " + pin)
        if pin == "minnesota-deaf-iftar-wilder-foundation-2024":
            credit = await page.locator(".leaflet-control-attribution").bounding_box()
            if not credit or not bounds or credit["y"] < bounds["y"] + bounds["height"] or (
                credit["x"] < 0 or credit["x"] + credit["width"] > width or
                credit["y"] + credit["height"] > 820
            ):
                errors.append("map credit obscured")
            overlap = await page.locator(".map-canvas").evaluate("""canvas => {
                const c = canvas.getBoundingClientRect();
                const pins = Array.from(canvas.querySelectorAll(".map-pin-icon"),
                    el => el.getBoundingClientRect()).filter(r =>
                    r.left >= c.left && r.right <= c.right && r.top >= c.top && r.bottom <= c.bottom);
                return !pins.length || pins.some((r, i) => pins.slice(i + 1).some(t =>
                    r.left < t.right && t.left < r.right && r.top < t.bottom && t.top < r.bottom));
            }""")
            if overlap:
                errors.append("missing or overlapping St. Paul markers")
        if await popup.locator("details[data-record]").count():
            canonical = "ramazon-songs-tashkent" if pin == "tashkent-ramadan-caroling-children" else pin
            if not await popup.locator(f'details[data-record="{canonical}"][open]').count():
                errors.append("wrong selection " + pin)
        await page.locator(".leaflet-popup-close-button").click(timeout=12000)
        await page.wait_for_timeout(350)
        if await popup.is_visible():
            errors.append("reopened " + pin)
    if not prefix:
        # Hold back the optional layer until the guest explicitly closes the popup.
        gate = asyncio.Event()

        async def late_causes(route):
            await gate.wait()
            await respond(route)

        await page.route("**/api/causes/map", late_causes)
        await page.goto(f"{BASE}/map?pin={next(iter(PINS))}", wait_until="domcontentloaded")
        await page.locator(".leaflet-popup").first.wait_for()
        await page.wait_for_timeout(1100)
        await page.locator(".leaflet-popup-close-button").click()
        async with page.expect_response(lambda r: r.url.endswith("/api/causes/map")):
            gate.set()
        await page.wait_for_timeout(650)
        if await page.locator(".leaflet-popup").count():
            errors.append("popup reopened on late response")
    await context.close()
    print(width, prefix or "/", errors or "passed", flush=True)
    return errors


async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        results = []
        for prefix in ("", "/ramadan"):
            results.extend(await asyncio.gather(*(check(browser, w, prefix) for w in (320, 390, 1280))))
        await browser.close()
        assert not any(results), results


if __name__ == "__main__":
    asyncio.run(main())
