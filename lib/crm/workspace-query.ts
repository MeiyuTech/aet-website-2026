import { z } from 'zod';

export const officeNames = ['Boston','New York','Miami','San Francisco','Los Angeles'];
export const workspaceQuery = z.object({
  view: z.enum(['applications','formal','equivalency','payments','documents']).default('applications'),
  filter: z.enum(['all','paid','attention','processing','completed']).default('all'),
  office: z.string().max(50).default('all'), q: z.string().trim().max(100).default(''),
  sort: z.enum(['newest','oldest','name']).default('newest'),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  export: z.literal('csv').optional(),
}).strict();
