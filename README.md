# Snowman Builder

A small browser game built with HTML, CSS, and JavaScript. No installation or build step is needed.

## Play

Open `index.html` in your browser.

- Use the slider to choose 2–5 snowballs.
- Aim the crosshair at each dashed target circle before clicking to throw; misses land in a side pile.
- After the last snowball lands, keep clicking to add the face, arms, scarf, and hat.
- Choose a scarf color swatch and set the nose length to S/M/L.
- Click the moon in the top-right corner to turn it into the sun and slowly melt/fade the snowman and snow pile, while accessories (including buttons) drop to the ground.
- Select **Start again** to rebuild.
- With the scene focused, Enter or Space performs the same action as clicking.

## Development

Edit `index.html` and refresh your browser to see changes.

## Testing

Run the Playwright option coverage script:

1. Install Playwright once: `npm install playwright`
2. Run: `node tests/playwright/test-all-options.mjs`
3. Open `tests/playwright/output/report.html` for the full HTML report and completed snowman screenshots.

