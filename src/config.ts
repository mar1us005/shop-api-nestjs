/** Settings from environment variables, with defaults for local development. */
export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/shop',
  adminApiKey: process.env.ADMIN_API_KEY ?? '',
};
