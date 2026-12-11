import { z } from 'zod';

export const loginSchema = z.object({
  employeeId: z.string().trim().min(1).max(50),
  password: z.string().min(1).max(128),
  rememberMe: z.boolean().optional().default(false)
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  employeeId: z.string().trim().min(3).max(50),
  email: z.string().trim().email().max(200),
  mobile: z.string().trim().min(7).max(20),
  requestedDesignationId: z.string().regex(/^[a-f\d]{24}$/i),
  requestedDepartmentId: z.string().regex(/^[a-f\d]{24}$/i),
  proposedManagerIds: z.array(z.string().regex(/^[a-f\d]{24}$/i)).max(10).default([]),
  password: z.string().min(10).max(128),
  confirmPassword: z.string().min(10).max(128),
  profileImage: z.string().nullable().optional(),
  reason: z.string().trim().min(10).max(1000)
}).refine((value) => value.password === value.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Passwords do not match'
});

export const forgotPasswordSchema = z.object({
  employeeId: z.string().trim().min(1).max(50)
});
