import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getSmartReplies(context: string, lastMessage: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are PRiTHVI, an intelligent chat assistant for the SNBPNG workspace. 
      Based on the chat history and the last message, suggest 3 natural-sounding replies.
      If the context is simple, suggest short replies (3-5 words). 
      If the context is complex or requires a thoughtful response, one of the replies should be a short paragraph (2-3 sentences).
      Context: ${context}
      Last Message: ${lastMessage}
      Return ONLY a JSON array of strings.`,
      config: {
        responseMimeType: "application/json",
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("AI Smart Reply Error:", error);
    return [];
  }
}

export async function autoCorrectMessage(text: string) {
  if (!text) return text;
  try {
    const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: `You are PRiTHVI. Auto-correct and improve this chat message for clarity, grammar, and professional but conversational tone.
      Message: "${text}"
      Return ONLY the corrected text. Do not include any extra commentary.`,
    });
    return response.text?.trim() || text;
  } catch (error) {
    console.error("AI Autocorrect Error:", error);
    return text;
  }
}

export async function checkMessageSafety(text: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze the following message for safety and professional standards: "${text}"
      Respond with ONLY "Appropriate" if it is safe and polite, or "Inappropriate" if it contains hate speech, violence, explicit content, or severe harassment.`,
    });
    const result = response.text?.trim() || 'Appropriate';
    return (result.includes('Inappropriate')) ? 'Inappropriate' : 'Appropriate';
  } catch (error) {
    console.error("Safety Check Error:", error);
    return 'Appropriate';
  }
}

export async function factCheckMessage(messageText: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are PRiTHVI, a rigorous fact-checker. Analyze the following message for factual accuracy: "${messageText}"
      
      Determine if the claims in the message are:
      1. Correct
      2. Incorrect
      3. Unverifiable/Opinion base
      
      Provide a concise explanation for your verdict. Mention sources if applicable. Be neutral and objective.
      Format the response in clear markdown.`,
    });
    return response.text || "I couldn't verify this information at this moment.";
  } catch (error) {
    console.error("Fact Check Error:", error);
    return "Error performing fact check.";
  }
}

export async function askAboutMessage(messageText: string, question: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are PRiTHVI, an AI assistant. Context: A user is asking about this chat message: "${messageText}"
      User Question: "${question}"
      
      Provide a helpful, professional, and concise answer.`,
    });
    return response.text || "I couldn't analyze that message right now.";
  } catch (error) {
    console.error("AI Question Error:", error);
    return "Error connecting to AI service.";
  }
}
