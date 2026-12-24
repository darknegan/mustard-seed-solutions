import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

describe('marketing CTA eyebrow styles', () => {
  it('hugs eyebrow label width in cta.scss', () => {
    const ctaScssPath = fileURLToPath(
      new URL('../src/app/home/sections/cta/cta.scss', import.meta.url),
    );
    const scss = readFileSync(ctaScssPath, 'utf8');
    expect(scss).toContain('align-self: flex-start');
    expect(scss).toContain('width: fit-content');
  });
});