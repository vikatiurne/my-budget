import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

const apiOrigin = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

interface GoogleSyncResponse {
  user?: { _id?: string };
  access_token?: string;
}

async function syncGoogleUser(user: {
  email?: string | null;
  name?: string | null;
  image?: string | null;
}): Promise<GoogleSyncResponse | null> {
  if (!apiOrigin || !user.email) return null;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const authOrigin = process.env.AUTH_URL?.replace(/\/$/, "");
  if (authOrigin) headers.Origin = authOrigin;

  try {
    const res = await fetch(`${apiOrigin}/api/user/google-sync`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        email: user.email,
        name: user.name,
        image: user.image,
      }),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as GoogleSyncResponse;
  } catch {
    return null;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      authorization: {
        params: {
          prompt: "select_account",
        },
      },
    }),
  ],
  pages: {
    signIn: "/",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;

        const synced = await syncGoogleUser(user);
        if (synced?.access_token) {
          token.backendAccessToken = synced.access_token;
        }
        if (synced?.user?._id) {
          token.backendUserId = synced.user._id;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id =
          (token.backendUserId as string) ?? (token.id as string);
      }
      session.backendAccessToken = token.backendAccessToken as
        | string
        | undefined;
      session.backendUserId = token.backendUserId as string | undefined;
      return session;
    },
  },
});
