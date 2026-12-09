const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(
  supabaseUrl || "http://127.0.0.1:54321",
  serviceRoleKey || "missing-service-role-key",
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  },
);

const createAuthClient = () =>
  createClient(
    supabaseUrl || "http://127.0.0.1:54321",
    process.env.SUPABASE_ANON_KEY || "missing-anon-key",
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    },
  );

const connectDB = async () => {
  const required = ["SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
  const { error } = await supabase.from("users").select("id").limit(1);
  if (error) throw new Error(`Supabase connection failed: ${error.message}`);
  console.log("Supabase connected successfully");
};

module.exports = { supabase, createAuthClient, connectDB };
