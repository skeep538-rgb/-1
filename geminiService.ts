
import { GoogleGenAI } from "@google/genai";

// Initialize the Google GenAI SDK using the API key from environment variables.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getAIWorkoutAdvice = async (currentRoutine: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `사용자의 현재 운동 루틴입니다: ${currentRoutine}. 이 루틴에 대한 피드백과 더 효율적인 운동 팁을 한국어로 3줄 이내로 간결하게 알려주세요.`,
      config: {
        systemInstruction: "당신은 전문 보디빌딩 코치입니다. 친절하고 전문적인 말투를 사용하세요.",
      },
    });
    // Access the generated text content via the .text property (not a method).
    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "AI 코치 연결에 실패했습니다. 나중에 다시 시도해주세요.";
  }
};
