// Tools only the app's owner sees (mapping courses). The owner's sign-in email is kept as a
// SHA-256 fingerprint so the address itself isn't in this public code.
const OWNERS = ['29b06b4e7b83a6d2ce1ce8bb16c764b99baebf3002f0ada97031fec77fb46d92'];

export async function isOwner(user) {
  const email = user?.email?.trim().toLowerCase();
  if (!email || !globalThis.crypto?.subtle) return false;
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(email));
  const hex = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
  return OWNERS.includes(hex);
}
