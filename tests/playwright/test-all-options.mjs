import assert from 'node:assert/strict';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..', '..');
const appUrl = pathToFileURL(path.join(root, 'index.html')).href;
const outputDir = path.join(__dirname, 'output');
const screenshotDir = path.join(outputDir, 'screenshots');
const reportPath = path.join(outputDir, 'report.html');

const scarfOptions = [
  { name: 'Terracotta', value: '#cc7258' },
  { name: 'Forest green', value: '#568c78' },
  { name: 'Golden yellow', value: '#ddb452' },
  { name: 'Lavender', value: '#8880af' },
  { name: 'Cranberry red', value: '#b84a62' },
  { name: 'Icy blue', value: '#87b7c9' },
  { name: 'Warm caramel', value: '#a98a72' }
];

const noseSizes = [
  { value: '1', label: 'S', aria: 'Small' },
  { value: '2', label: 'M', aria: 'Medium' },
  { value: '3', label: 'L', aria: 'Large' }
];

async function setRangeValue(page, selector, value) {
  await page.$eval(
    selector,
    (element, nextValue) => {
      element.value = nextValue;
      element.dispatchEvent(new Event('input', { bubbles: true }));
    },
    value
  );
}

async function waitForThrowToFinish(page) {
  await page.waitForFunction(
    () => document.querySelector('#status').textContent !== 'Snowball incoming!'
  );
}

async function throwByKeyboard(page, count) {
  await page.locator('canvas').focus();
  for (let i = 0; i < count; i++) {
    await page.keyboard.press('Enter');
    await waitForThrowToFinish(page);
  }
}

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function selectScarf(page, scarf) {
  await page.locator('#scarf').click();
  await page.locator(`.scarf-option[data-name="${scarf.name}"]`).click();
}

async function writeReport(results) {
  const total = results.length;
  const passed = results.filter(result => result.status === 'passed').length;
  const failed = total - passed;
  const rows = results
    .map(result => {
      const screenshotCell = result.screenshot
        ? `<a href="${escapeHtml(result.screenshot)}"><img src="${escapeHtml(result.screenshot)}" alt="${escapeHtml(result.name)}" width="220"></a>`
        : '—';
      return `<tr>
  <td>${escapeHtml(result.name)}</td>
  <td>${escapeHtml(result.status.toUpperCase())}</td>
  <td>${escapeHtml(result.details ?? '')}</td>
  <td>${screenshotCell}</td>
</tr>`;
    })
    .join('\n');

  const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Snowman Playwright Report</title>
<style>
body{font:15px system-ui;margin:24px;color:#1f2937;background:#f8fafc}
h1{margin:0 0 8px}p{margin:6px 0}
table{border-collapse:collapse;width:100%;margin-top:16px;background:white}
th,td{border:1px solid #d1d5db;padding:8px;vertical-align:top}
th{background:#e5e7eb;text-align:left}
.summary{display:flex;gap:14px;flex-wrap:wrap}
.pill{background:white;border:1px solid #d1d5db;border-radius:999px;padding:4px 10px}
</style>
<h1>Snowman Playwright Report</h1>
<div class="summary">
  <div class="pill">Total: ${total}</div>
  <div class="pill">Passed: ${passed}</div>
  <div class="pill">Failed: ${failed}</div>
</div>
<table>
<thead><tr><th>Test</th><th>Status</th><th>Details</th><th>Screenshot</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
</html>`;
  await writeFile(reportPath, html, 'utf8');
}

async function run() {
  await rm(outputDir, { recursive: true, force: true });
  await mkdir(screenshotDir, { recursive: true });
  const results = [];
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(appUrl);

    for (let snowballs = 2; snowballs <= 5; snowballs++) {
      await page.getByRole('button', { name: 'Start again' }).click();
      await setRangeValue(page, '#pieces', String(snowballs));
      const displayed = await page.locator('#number').inputValue();
      assert.equal(displayed, String(snowballs), `Snowball slider failed for ${snowballs}`);
      const status = await page.locator('#status').innerText();
      assert.match(status, new RegExp(`0 of ${snowballs}`), 'Status did not track snowball count');
    }
    results.push({ name: 'Snowball slider options (2-5)', status: 'passed' });

    for (const scarf of scarfOptions) {
      await selectScarf(page, scarf);
      const selectedName = await page.locator('#scarf-name').innerText();
      assert.equal(selectedName, scarf.name, `Scarf label failed for ${scarf.name}`);
      const selectedValue = await page.$eval('#scarf', element => element.value);
      assert.equal(selectedValue, scarf.value, `Scarf value failed for ${scarf.name}`);
    }
    results.push({ name: 'Scarf color options', status: 'passed' });

    for (const nose of noseSizes) {
      await setRangeValue(page, '#nose-length', nose.value);
      const label = (await page.locator('#nose-size').innerText()).trim();
      assert.equal(label, nose.label, `Nose output failed for ${nose.label}`);
      const aria = await page.locator('#nose-length').getAttribute('aria-valuetext');
      assert.equal(aria, nose.aria, `Nose aria label failed for ${nose.label}`);
    }
    results.push({ name: 'Nose length options (S/M/L)', status: 'passed' });

    for (const scarf of scarfOptions) {
      for (const nose of noseSizes) {
        const testName = `Completed snowman (${scarf.name}, nose ${nose.label})`;
        try {
          await page.getByRole('button', { name: 'Start again' }).click();
          await setRangeValue(page, '#pieces', '5');
          await selectScarf(page, scarf);
          await setRangeValue(page, '#nose-length', nose.value);
          await throwByKeyboard(page, 9);
          const completeMessage = await page.locator('#status').innerText();
          assert.equal(completeMessage, 'Your snowy friend is complete!');
          const screenshotName = `snowman-${slug(scarf.name)}-nose-${nose.label.toLowerCase()}.png`;
          const screenshotPath = path.join(screenshotDir, screenshotName);
          await page.screenshot({ path: screenshotPath });
          results.push({
            name: testName,
            status: 'passed',
            screenshot: `screenshots/${screenshotName}`
          });
        } catch (error) {
          results.push({
            name: testName,
            status: 'failed',
            details: error instanceof Error ? error.message : String(error)
          });
        }
      }
    }

    try {
      const sunClickPoint = await page.$eval('canvas', element => {
        const rect = element.getBoundingClientRect();
        return {
          x: rect.left + rect.width * (485 / 600),
          y: rect.top + rect.height * (75 / 440)
        };
      });
      await page.mouse.click(sunClickPoint.x, sunClickPoint.y);
      await page.waitForTimeout(300);
      const meltMessage = await page.locator('#status').innerText();
      assert.equal(meltMessage, 'The sun is out — everything is melting.');
      results.push({ name: 'Sun click starts melting', status: 'passed' });
    } catch (error) {
      results.push({
        name: 'Sun click starts melting',
        status: 'failed',
        details: error instanceof Error ? error.message : String(error)
      });
    }

    await writeReport(results);
    const failed = results.filter(result => result.status === 'failed');
    if (failed.length > 0) {
      throw new Error(`Playwright option coverage failed: ${failed.length} test(s) failed. See ${reportPath}`);
    }
    console.log(`Playwright option coverage passed. Report: ${reportPath}`);
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
