'use client';
import { createContext, useContext } from 'react';
import type { NoahSurfaceMode } from '@/lib/noah-surface';
import type { NoahUsageMeter } from './use-noah-usage-meter';
export const NoahSurfaceContext = createContext<{ mode: NoahSurfaceMode; base: string; hash: string; usageMeter?: NoahUsageMeter | null } | null>(null);
export const useNoahSurface = () => useContext(NoahSurfaceContext);
