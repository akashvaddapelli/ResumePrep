import { createClient } from "@neon/neon-js/supabase";

// Public endpoints: access to data is enforced by the rules in db/schema.sql.
export const neon = createClient({
  auth: { url: "https://ep-quiet-heart-bslu8vh9.neonauth.c-7.ap-southeast-1.aws.neon.tech/neondb/auth" },
  dataApi: { url: "https://ep-quiet-heart-bslu8vh9.apirest.c-7.ap-southeast-1.aws.neon.tech/neondb/rest/v1" },
});
