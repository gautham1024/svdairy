import { getActiveProducts } from '@/lib/server/cache';
import { handle } from '@/lib/server/http';

export const GET = handle(async () => Response.json(await getActiveProducts()));
