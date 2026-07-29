/**
 * AI service using Google Generative AI to generate product descriptions.
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import config from "../config/config.js";

const genAI = new GoogleGenerativeAI(config.gemini.apiKey);
const model = genAI.getGenerativeModel({ model: "gemini-3.6-flash" });

export const generateProductDescription = async ({
  name,
  categoryName,
  price,
  tags,
  variants,
}) => {
  let details = `- Name: ${name}`;

  if (categoryName) {
    details += `\n- Category: ${categoryName}`;
  }

  const prompt = `
You are an expert e-commerce copywriter specializing in fashion and clothing brands. Your writing style is persuasive, vivid, and tailored to the Pakistani market. You create compelling product descriptions that drive sales and build brand appeal.

Task:
Generate a short, compelling product description for a clothing item based on the provided product details. The description should be 15-25 words (maximum 30 words).

Product Details:
${details}

Format of Response:
Return ONLY the description text. Do not include any labels, bullet points, formatting, or additional text. Just the description. Keep it concise, sales-focused, and natural.
`.trim();

  const result = await model.generateContent(prompt);
  return result.response.text().trim();
};
