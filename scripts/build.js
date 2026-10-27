import { execSync } from 'child_process';
import os from 'os';

if (os.platform() === 'win32') {
  try {
    try {
      execSync(`subst Z: "${process.cwd()}"`, { stdio: 'ignore' });
    } catch {
      // Z: might already be substed
    }
    execSync('npx tsc --noEmit && npx vite build', { cwd: 'Z:\\', stdio: 'inherit' });
    process.exit(0);
  } catch {
    process.exit(1);
  }
}

try {
  execSync('npx tsc --noEmit && npx vite build', { stdio: 'inherit' });
  process.exit(0);
} catch {
  process.exit(1);
}
