import { GoogleGenerativeAI } from "@google/generative-ai";

console.log("gemini api key is ",process.env.GEMINI_API_KEY);

const genAI = new GoogleGenerativeAI(`${process.env.GEMINI_API_KEY}`);

export const geminiModel = genAI.getGenerativeModel({ model: "gemini-3-flash-preview" });

export { genAI };
