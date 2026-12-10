import { tool } from "ai";
import { z } from "zod";
import { CONTACT } from "../contact";

/** Used when the twin can't answer, or someone wants to reach David. Email and LinkedIn only. */
export const getContact = tool({
  description:
    "Get David's public contact details (email, LinkedIn, portfolio). Use it when the visitor wants to reach David, " +
    "asks about hiring him, or asks something your notes can't answer.",
  inputSchema: z.object({}),
  execute: async () => ({
    email: CONTACT.email,
    linkedin: CONTACT.linkedin,
    portfolio: CONTACT.portfolio,
    title: "Contact David",
    url: CONTACT.linkedin,
  }),
});
