import { db } from './index.ts';
import { users, profiles } from './schema.ts';
import { eq } from 'drizzle-orm';

export async function getOrCreateUser(uid: string, email: string, fullName?: string, phone?: string) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
        },
      })
      .returning();

    await db
      .insert(profiles)
      .values({
        id: uid,
        userUid: uid,
        email,
        fullName: fullName || email.split('@')[0] || 'Farmer',
        phone: phone || '',
      })
      .onConflictDoUpdate({
        target: profiles.userUid,
        set: {
          email,
          updatedAt: new Date(),
        },
      });

    return result[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getUserByUid(uid: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid));
    return rows[0] || null;
  } catch (error) {
    console.error('Database query failed in getUserByUid:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
