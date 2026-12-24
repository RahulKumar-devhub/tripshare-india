/**
 * Literal-text search helpers.
 *
 * User-supplied search text must never be interpreted as a regular
 * expression: an unescaped term like "[" is an invalid regex (MongoDB
 * throws, the API returned 500), ".*" matches everything, and crafted
 * patterns such as "(a+)+$" are a ReDoS risk. Escape every regex
 * metacharacter so the term is matched as plain text.
 */

// Escape all regex metacharacters so `value` matches literally.
const escapeRegExp = (value) => String(value ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Normalise a query-string search parameter: only plain strings count
// (objects/arrays from ?search[$gt]=… are ignored instead of crashing
// on .trim()), trimmed and length-capped.
const asSearchTerm = (value) => (typeof value === 'string' ? value.trim().slice(0, 100) : '');

// MongoDB case-insensitive literal substring match for a search term.
const literalRegex = (value) => ({ $regex: escapeRegExp(asSearchTerm(value)), $options: 'i' });

module.exports = { escapeRegExp, asSearchTerm, literalRegex };
