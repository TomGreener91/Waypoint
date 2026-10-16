/**
 * Grants or removes the `admin` custom claim (AUTH-4):
 *   npm run set-admin -- someone@company.com [--remove]
 * Targets the emulators unless FIREBASE_PROJECT is set.
 */
import { logger } from '../src/utils/logger';
import { initAdmin } from './lib/admin';

const [email, flag] = process.argv.slice(2);
if (!email || (flag && flag !== '--remove')) {
  logger.error('Usage: npm run set-admin -- <email> [--remove]');
  process.exit(1);
}

const { auth, projectId } = initAdmin();
const grant = flag !== '--remove';

try {
  const user = await auth.getUserByEmail(email.toLowerCase());
  const { admin: _previous, ...otherClaims } = user.customClaims ?? {};
  await auth.setCustomUserClaims(user.uid, grant ? { ...otherClaims, admin: true } : otherClaims);
  logger.info(
    `${grant ? 'Granted' : 'Removed'} admin for ${user.email} on ${projectId}. ` +
      'It applies after they sign out and back in.',
  );
} catch (e) {
  logger.error(`set-admin failed for ${email}: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
}
