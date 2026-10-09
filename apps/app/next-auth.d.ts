import { type DefaultSession } from 'next-auth';

export type ExtendedUser = DefaultSession['user'] & {
  profileComplete: boolean;
  id: string;
};

declare module 'next-auth' {
  interface Session {
    user: ExtendedUser;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string;
  }
}
