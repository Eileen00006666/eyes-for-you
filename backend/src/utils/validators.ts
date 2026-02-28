/**
 * Validation utilities
 */

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Validate password strength
 */
export function isStrongPassword(password: string): {
    valid: boolean;
    errors: string[];
} {
    const errors: string[] = [];

    if (password.length < 8) {
        errors.push('Password must be at least 8 characters');
    }
    if (!/[a-z]/.test(password)) {
        errors.push('Password must contain lowercase letters');
    }
    if (!/[A-Z]/.test(password)) {
        errors.push('Password must contain uppercase letters');
    }
    if (!/[0-9]/.test(password)) {
        errors.push('Password must contain numbers');
    }
    if (!/[!@#$%^&*]/.test(password)) {
        errors.push('Password must contain special characters (!@#$%^&*)');
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}

/**
 * Validate display name
 */
export function isValidDisplayName(name: string): boolean {
    return name.length >= 2 && name.length <= 100;
}

/**
 * Sanitize user input
 */
export function sanitizeInput(input: string): string {
    return input.trim().replace(/[<>]/g, '');
}

/**
 * Validate UID format
 */
export function isValidUID(uid: string): boolean {
    return /^[a-zA-Z0-9]{28}$/.test(uid);
}
