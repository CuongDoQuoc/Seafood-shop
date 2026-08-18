import { SetMetadata } from '@nestjs/common';

// Marks a route as not requiring authentication even though a global guard
// may be registered. Not used globally in this app (guards are applied
// per-controller/route), but kept available for convenience.
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
