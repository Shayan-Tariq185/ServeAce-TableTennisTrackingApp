import { z } from 'zod';

// Usernames are used in URLs/queries and shown publicly on leaderboards/profiles,
// so we keep them restricted to a safe, predictable character set.
const usernameSchema = z
  .string()
  .trim()
  .min(3, 'Username must be at least 3 characters')
  .max(20, 'Username must be 20 characters or fewer')
  .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores');

const passwordSchema = z.string().min(8, 'Password must be at least 8 characters');

// Step 1 — required account fields. This is what actually creates the
// auth user + profile row.
export const signUpSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(60, 'Full name must be 60 characters or fewer'),
  username: usernameSchema,
  email: z.string().trim().email('Enter a valid email address'),
  password: passwordSchema,
});

export type SignUpFormData = z.infer<typeof signUpSchema>;

// Step 2 — optional profile details, shown after the account already
// exists, with a Skip option. Everything here is optional since the user
// can choose to fill in none, some, or all of it.
export const optionalProfileSchema = z.object({
  avatarUri: z.string().optional(),
  dominantHand: z.enum(['left', 'right']).optional(),
  racketType: z.enum(['readymade', 'custom']).optional(),
  racketName: z.string().trim().max(80).optional(),
  bladeName: z.string().trim().max(80).optional(),
  rubberRedName: z.string().trim().max(80).optional(),
  rubberBlackName: z.string().trim().max(80).optional(),
});

export type OptionalProfileFormData = z.infer<typeof optionalProfileSchema>;

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1, 'Password is required'),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
