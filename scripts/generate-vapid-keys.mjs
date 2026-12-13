// Prints a fresh VAPID key pair for web push. Run once, copy the values into env/.env.* and the host's env vars.
// Never regenerate on a live app: every phone would have to subscribe again.
import { generateVAPIDKeys } from 'web-push';

const { publicKey, privateKey } = generateVAPIDKeys();

console.log(`VAPID_PUBLIC_KEY=${publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${privateKey}`);
console.log('VAPID_SUBJECT=mailto:jouw-adres@voorbeeld.be');
