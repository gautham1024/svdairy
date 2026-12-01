import { unstable_cache, revalidateTag } from 'next/cache';
import { prisma, ensureSetup } from './db';

// Next's server data cache: on Vercel it is shared by every serverless instance, unlike a module variable
const HOUR = 60 * 60; // seconds

export const getSettings = unstable_cache(async () => {
  await ensureSetup();
  return prisma.settings.findUnique({ where: { id: 1 } });
}, ['settings'], { tags: ['settings'], revalidate: HOUR });

export const getActiveProducts = unstable_cache(() => prisma.product.findMany({
  where: { isActive: true },
  orderBy: { createdAt: 'desc' },
}), ['active-products'], { tags: ['products'], revalidate: HOUR });

// expire: 0 so the very next request reads the DB instead of getting one more stale copy
export const refreshSettings = () => revalidateTag('settings', { expire: 0 });
export const refreshProducts = () => revalidateTag('products', { expire: 0 });
