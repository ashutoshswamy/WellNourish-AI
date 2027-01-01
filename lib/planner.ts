import { GoogleGenerativeAI, SchemaType, type Schema } from "@google/generative-ai";
import { z } from "zod";

// Shared by whole-plan generation and single-meal swaps.

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export const mealTypes = ["breakfast", "lunch", "dinner", "snacks"] as const;

export const generatedMealSchema = z.object({
  type: z.enum(mealTypes),
  name: z.string().trim().min(1),
  description: z.string().trim().min(1),
  calories: z.number().int().positive(),
  protein: z.string().trim().min(1),
  carbs: z.string().trim().min(1),
  fat: z.string().trim().min(1),
  ingredients: z.array(z.string().trim().min(1)).min(1),
  instructions: z.string().trim().min(1),
});

export const mealResponseSchema = {
  type: SchemaType.OBJECT,
  properties: {
    type: {
      type: SchemaType.STRING,
      format: "enum",
      enum: [...mealTypes],
    },
    name: { type: SchemaType.STRING },
    description: { type: SchemaType.STRING },
    calories: { type: SchemaType.INTEGER, format: "int32" },
    protein: { type: SchemaType.STRING },
    carbs: { type: SchemaType.STRING },
    fat: { type: SchemaType.STRING },
    ingredients: {
      type: SchemaType.ARRAY,
      items: { type: SchemaType.STRING },
    },
    instructions: { type: SchemaType.STRING },
  },
  required: [
    "type",
    "name",
    "description",
    "calories",
    "protein",
    "carbs",
    "fat",
    "ingredients",
    "instructions",
  ],
} as const;

// Helper to sanitize text for LLM prompt
export function sanitizeForPrompt(text: string | null | undefined): string {
  if (!text) return "None";
  // Remove potential control characters and excessive whitespace
  return text
    .replace(/[\x00-\x1F\x7F-\x9F]/g, "")
    .trim()
    .slice(0, 500);
}

export async function generateJsonText(prompt: string, responseSchema: Schema): Promise<string> {
  const model = genAI.getGenerativeModel({
    model: "gemini-3.5-flash-lite",
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema,
      temperature: 0.4,
      topP: 0.9,
      maxOutputTokens: 65536,
    },
  });
  const result = await model.generateContent(prompt);
  return result.response.text();
}

/** How far a day's calories may sit from the target. */
export const calorieTolerance = (target: number) => Math.max(150, Math.round(target * 0.1));
