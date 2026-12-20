const test = require('node:test');
const assert = require('node:assert/strict');

const {
    generateShortCode,
    isValidAlias
} = require('../utils/shortCode.cjs');

test('generates an eight-character short code', () => {
    assert.match(generateShortCode(), /^[a-zA-Z0-9_-]{8}$/);
});

test('generates distinct short codes in a sample', () => {
    const codes = new Set();

    for (let i = 0; i < 1000; i++) {
        codes.add(generateShortCode());
    }

    assert.equal(codes.size, 1000);
});

test('accepts valid custom aliases', () => {
    assert.equal(isValidAlias('vinay-portfolio'), true);
});

test('rejects aliases containing spaces', () => {
    assert.equal(isValidAlias('my portfolio'), false);
});

test('rejects short aliases', () => {
    assert.equal(isValidAlias('ab'), false);
});

test('rejects reserved aliases', () => {
    assert.equal(isValidAlias('admin'), false);
});

test('rejects missing aliases', () => {
    assert.equal(isValidAlias(null), false);
});

test('rejects excessively long aliases', () => {
    assert.equal(isValidAlias('a'.repeat(33)), false);
});
