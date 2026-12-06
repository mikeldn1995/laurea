import 'server-only';
import { type Db, MongoClient, MongoServerError, ObjectId } from 'mongodb';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';

type InvoiceDoc = { customer: string; amount_cents: number; status: 'pending' | 'paid' };
type Invoice = InvoiceDoc & { id: string };
type Session = { _id: string; expiresAt: Date };
type Attempt = Session & { count: number };
let connection: Promise<Db> | undefined;
const ttl = 60 * 60 * 8;
const cookieName = 'acme_demo_session';
const hash = (s: string) => createHash('sha256').update(s).digest('hex');

async function db() {
  if (!connection) {
    const uri = process.env.MONGODB_URI;
    const name = process.env.MONGODB_DB;
    if (!uri || !name || !/^laurea_acme_[a-z0-9_]+$/.test(name)) {
      throw new Error('Configure a dedicated ACME MongoDB database.');
    }
    const client = new MongoClient(uri, {
      maxPoolSize: 4, minPoolSize: 0, maxIdleTimeMS: 60_000,
      serverSelectionTimeoutMS: 5_000, waitQueueTimeoutMS: 5_000,
      ...(process.env.VERCEL === '1' ? { tls: true } : {}),
    });
    connection = (async () => {
      await client.connect();
      const store = client.db(name);
      await Promise.all([
        store.collection('acme_sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
        store.collection('acme_login_attempts').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      ]);
      return store;
    })().catch(async (error) => {
      connection = undefined;
      await client.close().catch(() => {});
      throw error;
    });
  }
  return connection;
}

export async function isSignedIn() {
  const token=(await cookies()).get(cookieName)?.value;
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return false;
  const q=await db();
  return !!(await q.collection<Session>('acme_sessions').findOne({ _id: hash(token), expiresAt: { $gt: new Date() } }));
}

export async function requireSession() {
  if (!(await isSignedIn())) redirect('/login');
}

export async function signIn(password:string) {
  const expected=process.env.ACME_DEMO_PASSWORD;
  if (!expected || expected.length < 12) return false;
  const h=await headers();
  const address=h.get('x-vercel-forwarded-for')?.split(',')[0].trim() || 'local';
  const key=createHmac('sha256',expected).update(address).digest('hex');
  const q=await db();
  const attempts = q.collection<Attempt>('acme_login_attempts');
  const now = new Date();
  const windowEnd = new Date(now.getTime() + 10 * 60_000);
  const expired = { $lte: [{ $ifNull: ['$expiresAt', new Date(0)] }, now] };
  const increment = () => attempts.findOneAndUpdate({ _id: key }, [{ $set: {
    count: { $cond: [expired, 1, { $min: [{ $add: ['$count', 1] }, 100] }] },
    expiresAt: { $cond: [expired, windowEnd, '$expiresAt'] },
  } }], { upsert: true, returnDocument: 'after' });
  let attempt;
  try { attempt = await increment(); }
  catch (error) {
    if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
    attempt = await increment();
  }
  if (!attempt || attempt.count > 8 || !timingSafeEqual(Buffer.from(hash(expected)), Buffer.from(hash(password)))) return false;
  const token = randomBytes(32).toString('hex');
  await q.collection<Session>('acme_sessions').insertOne({ _id: hash(token), expiresAt: new Date(Date.now() + ttl * 1000) });
  await attempts.deleteOne({ _id: key, count: attempt.count, expiresAt: attempt.expiresAt });
  (await cookies()).set(cookieName,token,{httpOnly:true,secure:process.env.VERCEL==='1'||process.env.ACME_SECURE_COOKIE==='1',sameSite:'lax',path:'/',maxAge:ttl});
  return true;
}

export async function signOut() {
  const jar=await cookies(), token=jar.get(cookieName)?.value;
  if (token && /^[0-9a-f]{64}$/.test(token)) { const q=await db(); await q.collection<Session>('acme_sessions').deleteOne({ _id: hash(token) }); }
  jar.delete(cookieName);
}

export async function invoiceTotals() {
  await requireSession();
  const q = await db();
  const [totals] = await q.collection<InvoiceDoc>('acme_invoices').aggregate<{
    count: number; paid: number; pending: number;
  }>([{ $group: {
    _id: null, count: { $sum: 1 },
    paid: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, '$amount_cents', 0] } },
    pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, '$amount_cents', 0] } },
  } }]).toArray();
  return totals ?? { count: 0, paid: 0, pending: 0 };
}

export async function listInvoices(): Promise<Invoice[]> {
  await requireSession();
  const q=await db();
  const rows = await q.collection<InvoiceDoc>('acme_invoices').find().sort({ _id: -1 }).toArray();
  return rows.map(({ _id, ...fields }) => ({ id: _id.toHexString(), ...fields }));
}

export async function createInvoice(customer: string, cents: number, status: Invoice['status']) {
  await requireSession();
  const q = await db();
  await q.collection<InvoiceDoc>('acme_invoices').insertOne({ customer, amount_cents: cents, status });
}
export async function updateInvoice(id: string, customer: string, cents: number, status: Invoice['status']) {
  await requireSession();
  const q = await db();
  const result = await q.collection<InvoiceDoc>('acme_invoices').updateOne(
    { _id: new ObjectId(id) }, { $set: { customer, amount_cents: cents, status } });
  return result.matchedCount === 1;
}
export async function removeInvoice(id: string) {
  await requireSession();
  const q = await db();
  return (await q.collection<InvoiceDoc>('acme_invoices').deleteOne({ _id: new ObjectId(id) })).deletedCount === 1;
}
