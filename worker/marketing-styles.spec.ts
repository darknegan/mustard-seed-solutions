import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

describe('marketing CTA eyebrow styles', () => {
  it('defines global p-button flex layout in styles.scss', () => {
    const stylesPath = fileURLToPath(new URL('../src/styles.scss', import.meta.url));
    const scss = readFileSync(stylesPath, 'utf8');
    expect(scss).toContain('display: inline-flex');
    expect(scss).toContain('gap: 0.5rem');
    expect(scss).toContain('.p-button-icon-right');
    expect(scss).toContain('min-height: 3.61125rem');
    expect(scss).toContain('min-height: 3.125rem');
  });

  it('hugs eyebrow label width in cta.scss', () => {
    const ctaScssPath = fileURLToPath(
      new URL('../src/app/home/sections/cta/cta.scss', import.meta.url),
    );
    const scss = readFileSync(ctaScssPath, 'utf8');
    expect(scss).toContain('align-self: flex-start');
    expect(scss).toContain('width: fit-content');
  });
});