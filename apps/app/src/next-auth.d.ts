import { type DefaultSession } from 'next-auth';

export type ExtendedUser = DefaultSession['user'] & {
  profileComplete: boolean;
  id: string;
};

declare module 'next-auth' {
  interface Session {
    householdId: string | null;
    apiAccessToken?: string;
    apiRefreshToken?: string;
    apiAccessTokenExpires?: number;
    user: ExtendedUser;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string;
  }
}
