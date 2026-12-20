const crypto = require('node:crypto');

function generateShortCode() {
    return crypto.randomBytes(6).toString('base64url');
}

function isValidAlias(alias) {
    return typeof alias === 'string' &&
        /^[a-zA-Z0-9_-]{3,32}$/.test(alias) &&
        !['admin', 'api', 'health'].includes(alias.toLowerCase());
}

module.exports = {
    generateShortCode,
    isValidAlias
};
