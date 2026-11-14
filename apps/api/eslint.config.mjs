import { defineConfig } from 'eslint/config';
// Despite its name, this preset is typescript-eslint's recommended rules: nothing
// Next.js-specific. Reusing it avoids adding typescript-eslint as a direct dependency.
import typescript from 'eslint-config-next/typescript';

export default defineConfig([...typescript]);
