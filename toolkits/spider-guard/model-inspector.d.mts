import type { ProgramFinding } from './program-inspector.mjs';
export function inspectModelArtifact(name: string, bytes: Uint8Array): ProgramFinding[];
export function inspectModelConfiguration(name: string, source: string): ProgramFinding[];
