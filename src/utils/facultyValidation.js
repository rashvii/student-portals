/**
 * Validation Utility for Faculty Recruitment Portal
 * Ported from teammate's original code.
 */

export const REGEX = {
    NAME: /^[A-Za-z\s.]+$/,
    EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    MOBILE: /^\d+$/,
    YEAR: /^\d{4}$/
};

export const filters = {
    name: (val) => val.replace(/[^A-Za-z\s.]/g, ''),
    digits: (val, maxLen) => {
        const cleaned = val.replace(/\D/g, '');
        return maxLen ? cleaned.slice(0, maxLen) : cleaned;
    }
};

export const validators = {
    name: (val) => REGEX.NAME.test(val),
    email: (val) => REGEX.EMAIL.test(val),
    year: (val, min = 1900, max = new Date().getFullYear()) => {
        const year = parseInt(val);
        return !isNaN(year) && year >= min && year <= max;
    },
    mobile: (val, pattern) => {
        const regex = pattern || /^\d{10}$/;
        // Support regex objects or strings
        const actualRegex = (typeof regex === 'string') ? new RegExp(regex) : regex;
        return actualRegex.test(val);
    }
};
