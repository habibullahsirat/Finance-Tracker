import "server-only";

export function getRequiredServerEnv(name: "DATABASE_URL" | "DIRECT_URL"): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(
      `Missing required environment variable ${name}. Copy .env.example to .env and configure your Supabase database connection.`,
    );
  }

  try {
    const protocol = new URL(value).protocol;

    if (protocol !== "postgres:" && protocol !== "postgresql:") {
      throw new Error();
    }
  } catch {
    throw new Error(
      `Invalid ${name}. Use a PostgreSQL connection URL copied from your Supabase project.`,
    );
  }

  return value;
}
