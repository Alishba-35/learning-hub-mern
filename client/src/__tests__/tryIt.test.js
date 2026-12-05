import { describe, expect, it } from 'vitest';
import { buildRunnerDoc, languageFor, sampleHtml, standalone } from '../services/runner.js';

describe('Edit & Run helpers', () => {
  it('picks a language only for code that can run in the browser', () => {
    expect(languageFor('javascript', 'console.log(1)')).toBe('javascript');
    expect(languageFor('dsa', 'print(1)')).toBe('python');
    expect(languageFor('javascript', '<button>Hi</button>')).toBe('html');
    expect(languageFor('typescript', 'npx tsc --init')).toBe('');
    expect(languageFor('javascript', '{ "a": 1 }')).toBe('');
    expect(languageFor('java', 'class A {}')).toBe('');
    // Node/Express lessons aur import wala code browser mein nahi chalta
    expect(languageFor('nodejs', 'console.log(1)')).toBe('');
    expect(languageFor('javascript', "import fs from 'node:fs';")).toBe('');
    expect(languageFor('javascript', "const x = require('express');")).toBe('');
  });

  it('prepares the elements and variables an example needs', () => {
    expect(sampleHtml('javascript', 'hoverBtn.addEventListener("click", f)')).toContain('<button id="hoverBtn">');
    expect(standalone('console.log(numbers.length)')).toMatch(/^let numbers/);
  });

  it('user code cannot break out of its script tag', () => {
    for (const language of ['javascript', 'python']) {
      expect(buildRunnerDoc({ language, code: '</script><b>', runId: 1 })).not.toContain('</script><b>');
    }
  });
});
