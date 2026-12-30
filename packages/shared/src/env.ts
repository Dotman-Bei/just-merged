/** Settings come from environment variables. Their names are in .env.example, never their values. */
export function need(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`missing setting ${name}`);
  return value;
}

export const maybe = (name: string): string | null => process.env[name] || null;
