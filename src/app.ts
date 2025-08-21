import cors from "cors";
import express, { Express } from "express";
import Groq from "groq-sdk";

const app: Express = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true,
  })
);

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
});

export async function getGroqChatCompletion(content: string) {
  const chat = await groq.chat.completions.create({
    messages: [
      {
        role: "system",
        content: `You are a Datbase schema generator.Output must strictly follow the provided JSON schema, which mimics Prisma Schema Language.`,
      },
      {
        role: "user",
        content,
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "prisma_schema",
        schema: {
          type: "object",
          properties: {
            models: {
              type: "object",
              additionalProperties: {
                type: "object",
                properties: {
                  fields: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        type: { type: "string" },
                        attributes: {
                          type: "array",
                          items: { type: "string" },
                        },
                      },
                      required: ["name", "type"],
                    },
                  },
                },
                required: ["fields"],
              },
            },
          },
          required: ["models"],
        },
      },
    },
    model: "moonshotai/kimi-k2-instruct",
  });

  console.log("Chat completion request sent to Groq");
  return JSON.parse(chat.choices[0]?.message?.content as string) || "";
}

app.post("/hello", async (req, res) => {
  const { name } = req.body;
  const message = await getGroqChatCompletion(
    "Give me a schema for E-Commerce"
  );
  res.json({ message });
});

export default app;
