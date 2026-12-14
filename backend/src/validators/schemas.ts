import { z } from 'zod';

export const nameSchema = z
  .string()
  .trim()
  .min(20, 'Name must be at least 20 characters long.')
  .max(60, 'Name must not exceed 60 characters.');

export const addressSchema = z
  .string()
  .trim()
  .min(1, 'Address is required.')
  .max(400, 'Address must not exceed 400 characters.');

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(255, 'Email must not exceed 255 characters.')
  .email('Please enter a valid email address.');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(16, 'Password must not exceed 16 characters.')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
  .regex(/[^A-Za-z0-9]/, 'Password must include at least one special character.');

export const roleSchema = z.enum(['SYSTEM_ADMIN', 'NORMAL_USER', 'STORE_OWNER']);

export const signupSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  address: addressSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required.'),
});

export const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: passwordSchema,
});

export const createUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  address: addressSchema,
  password: passwordSchema,
  role: roleSchema.default('NORMAL_USER'),
});

export const createStoreSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    address: addressSchema,
    ownerId: z.number().int().positive().nullable().optional(),
    createOwnerAccount: z.boolean().optional(),
    ownerName: nameSchema.optional(),
    ownerEmail: emailSchema.optional(),
    ownerAddress: addressSchema.optional(),
    ownerPassword: passwordSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.createOwnerAccount) {
      if (!data.ownerPassword) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['ownerPassword'],
          message: 'Owner password is required when creating a store owner account.',
        });
      }
    }
  });

export const submitRatingSchema = z.object({
  rating: z
    .number({ invalid_type_error: 'Rating must be a number.' })
    .int('Rating must be a whole number.')
    .min(1, 'Rating must be between 1 and 5.')
    .max(5, 'Rating must be between 1 and 5.'),
});
