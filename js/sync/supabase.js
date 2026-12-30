import { createClient } from '@supabase/supabase-js';
export function create({ url, publishableKey }) {
  const db = createClient(url, publishableKey), ok = ({ data, error }) => { if (error) throw error; return data; };
  const uid = async () => (await db.auth.getSession()).data.session?.user.id ?? null;
  return {
    user: async () => (await db.auth.getSession()).data.session?.user.email ?? null,
    signIn: async email => ok(await db.auth.signInWithOtp({ email })),
    verify: async (email, token) => ok(await db.auth.verifyOtp({ email, token, type: 'email' })),
    signOut: async () => { await db.auth.signOut(); },
    pull: async () => ok(await db.from('progress').select('data').eq('user_id', await uid()).maybeSingle())?.data ?? null,
    push: async data => { ok(await db.from('progress').upsert({ user_id: await uid(), data, updated_at: new Date().toISOString() })); }
  };
}
