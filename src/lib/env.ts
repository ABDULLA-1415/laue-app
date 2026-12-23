export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      anonKey &&
      !url.includes("your-project-ref") &&
      !anonKey.includes("your-supabase-anon-key") &&
      url.startsWith("https://")
  );
}

export function isServiceRoleConfigured(): boolean {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(
    isSupabaseConfigured() &&
      key &&
      !key.includes("your-supabase-service-role-key")
  );
}

export function isOpenAIConfigured(): boolean {
  const key = process.env.OPENAI_API_KEY;
  return Boolean(key && !key.includes("sk-your-openai-api-key") && key.length > 12);
}

export function getOpenAIChatModel(): string {
  return process.env.OPENAI_CHAT_MODEL?.trim() || "gpt-4o-mini";
}

export function getOpenAIEmbeddingModel(): string {
  return process.env.OPENAI_EMBEDDING_MODEL?.trim() || "text-embedding-3-small";
}

export function getSystemIntegrationStatus() {
  return {
    supabasePublic: isSupabaseConfigured(),
    supabaseServiceRole: isServiceRoleConfigured(),
    openAI: isOpenAIConfigured(),
    openAIChatModel: getOpenAIChatModel(),
    openAIEmbeddingModel: getOpenAIEmbeddingModel(),
    submissionSaltConfigured: Boolean(
      process.env.SUBMISSION_IP_SALT &&
        process.env.SUBMISSION_IP_SALT !== "change-me-to-a-long-random-secret-salt"
    ),
  };
}
