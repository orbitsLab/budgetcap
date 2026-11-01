'use server';

import { prisma } from '@budgetcap/db/client';
import bcrypt from 'bcrypt';
import { AuthError } from 'next-auth';
import { z } from 'zod';
import { auth, signIn } from '@/lib/auth';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  householdName: z
    .string()
    .min(2, 'Household name must be at least 2 characters'),
});

export type RegisterState = {
  errors?: {
    name?: string[];
    email?: string[];
    password?: string[];
    householdName?: string[];
    _form?: string[];
  };
  success?: boolean;
};

export async function registerUser(
  _prevState: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  const raw = {
    name: formData.get('name'),
    email: formData.get('email'),
    password: formData.get('password'),
    householdName: formData.get('householdName'),
  };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors };
  }

  const { name, email, password, householdName } = parsed.data;

  // Check for duplicate email
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { errors: { email: ['This email is already registered.'] } };
  }

  const passwordHash = await bcrypt.hash(password, 12);

  // Create User + Household + HouseholdMember in a transaction
  // biome-ignore lint/suspicious/noExplicitAny: transaction client typing
  await prisma.$transaction(async (tx: any) => {
    const user = await tx.user.create({
      data: { name, email, passwordHash },
    });

    const household = await tx.household.create({
      data: { name: householdName, ownerId: user.id },
    });

    await tx.householdMember.create({
      data: { householdId: household.id, userId: user.id, role: 'OWNER' },
    });
  });

  return { success: true };
}

export type LoginState = {
  errors?: { _form?: string[] };
  success?: boolean;
};

export async function loginUser(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  try {
    await signIn('credentials', {
      email: formData.get('email'),
      password: formData.get('password'),
      redirect: false,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case 'CredentialsSignin':
          return { errors: { _form: ['Invalid email or password.'] } };
        default:
          return {
            errors: { _form: ['Something went wrong. Please try again.'] },
          };
      }
    }
    throw error;
  }

  // Return success — the client component will call router.push("/budget").
  return { success: true };
}

// ─── Password management ───────────────────────────────────────────────────

export type PasswordActionState = {
  error?: string;
  success?: boolean;
};

const setPasswordSchema = z
  .object({
    newPassword: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

/**
 * Set a password for an OAuth-only user (no passwordHash yet).
 */
export async function setPassword(
  _prevState: PasswordActionState,
  formData: FormData,
): Promise<PasswordActionState> {
  const session = await auth();
  if (!session?.user?.id) return { error: 'Not authenticated.' };

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) return { error: 'User not found.' };
  if (user.passwordHash)
    return { error: 'Password already set. Use Change Password instead.' };

  const raw = {
    newPassword: formData.get('newPassword'),
    confirmPassword: formData.get('confirmPassword'),
  };

  const parsed = setPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message ?? 'Invalid input.';
    return { error: firstError };
  }

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
  await prisma.user.update({
    where: { id: session.user.id },
    data: { passwordHash },
  });

  return { success: true };
}

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

/**
 * Change password for a user who already has one (credentials user).
 */
export async function changePassword(
  _prevState: PasswordActionState,
  formData: FormData,
): Promise<PasswordActionState> {
  const session = await auth();
  if (!session?.user?.id) return { error: 'Not authenticated.' };

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) return { error: 'User not found.' };
  if (!user.passwordHash)
    return { error: 'No password set. Use Set Password instead.' };

  const raw = {
    currentPassword: formData.get('currentPassword'),
    newPassword: formData.get('newPassword'),
    confirmPassword: formData.get('confirmPassword'),
  };

  const parsed = changePasswordSchema.safeParse(raw);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message ?? 'Invalid input.';
    return { error: firstError };
  }

  const passwordMatch = await bcrypt.compare(
    parsed.data.currentPassword,
    user.passwordHash,
  );
  if (!passwordMatch) return { error: 'Current password is incorrect.' };

  const newHash = await bcrypt.hash(parsed.data.newPassword, 12);
  await prisma.user.update({
    where: { id: session.user.id },
    data: { passwordHash: newHash },
  });

  return { success: true };
}
