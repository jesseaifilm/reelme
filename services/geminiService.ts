import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResponse, MovieStyle, AspectRatio } from "../types";
import { MOVIE_STYLES } from "../constants";

// Analyze multiple portrait images and generate a cinematic concept using a reasoning model
export async function analyzePortraits(images: string[], style: MovieStyle, aspectRatio: AspectRatio): Promise<AnalysisResponse> {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please ensure you have selected a valid project.");
  }
  
  const ai = new GoogleGenAI({ apiKey });
  
  const imageParts = images.map(img => ({
    inlineData: {
      data: img.split(',')[1],
      mimeType: 'image/jpeg'
    }
  }));

  const styleConfig = MOVIE_STYLES.find(s => s.id === style);
  const isSpiderVerse = style === MovieStyle.SPIDER_VERSE;
  
  const systemInstruction = `You are a cinematic director AI.
  Analyze the provided character portraits.
  
  GOAL: Generate a 15-second cinematic trailer concept.
  STYLE: ${isSpiderVerse 
    ? 'Spider-Man: Across the Spider-Verse (Halftone, ink lines, high-stylization)' 
    : `${styleConfig?.name}: ${styleConfig?.description}`}
  ASPECT RATIO: ${aspectRatio}

  OUTPUT ONLY JSON:
  {
    "storyboard_summary": "Describe the 15-second visual flow in 3-4 sentences.",
    "veo_master_prompt": "A detailed cinematic video prompt for the Veo model. Include lighting, camera movement, and character actions matching the style."
  }`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          ...imageParts,
          { text: `Create a cinematic concept for these portraits in ${aspectRatio} format using the ${styleConfig?.name} style.` }
        ]
      },
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            storyboard_summary: { type: Type.STRING },
            veo_master_prompt: { type: Type.STRING }
          },
          required: ['storyboard_summary', 'veo_master_prompt']
        }
      }
    });

    const jsonStr = response.text?.trim();
    if (!jsonStr) throw new Error("The character analysis returned an empty response.");
    return JSON.parse(jsonStr);
  } catch (err: any) {
    console.error("Analysis error:", err);
    throw new Error(`Facial Analysis Failed: ${err.message || "Unknown error"}`);
  }
}

// Generate a cinematic video using the Veo model
export async function generateCinematicVideo(prompt: string, aspectRatio: AspectRatio, onUpdate?: (msg: string) => void): Promise<string> {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing for video generation.");
  }

  const ai = new GoogleGenAI({ apiKey });
  
  onUpdate?.("Transmitting prompt to Cinematic Engine...");
  
  try {
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      config: {
        numberOfVideos: 1,
        resolution: '1080p',
        aspectRatio: aspectRatio
      }
    });

    onUpdate?.("Synthesizing frames (this may take 1-2 minutes)...");

    let attempts = 0;
    while (!operation.done) {
      attempts++;
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
      
      if (operation.error) {
        throw new Error(operation.error.message || "Video Engine encountered a processing error.");
      }
      
      if (attempts % 3 === 0) {
        onUpdate?.("Polishing cinematic effects and lighting...");
      } else if (attempts % 2 === 0) {
        onUpdate?.("Rendering visual layers...");
      }
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) {
      throw new Error("Generation finished but no video link was returned.");
    }

    onUpdate?.("Retrieving master video file...");
    
    // Explicitly add key to URI as per documentation
    const videoResponse = await fetch(`${downloadLink}&key=${apiKey}`);
    if (!videoResponse.ok) {
      const errorText = await videoResponse.text();
      console.error("Download failure detail:", errorText);
      throw new Error(`Master file retrieval failed (${videoResponse.status}).`);
    }
    
    const blob = await videoResponse.blob();
    if (blob.size < 1000) {
      throw new Error("The returned video file appears to be corrupted or empty.");
    }
    
    return URL.createObjectURL(blob);
  } catch (err: any) {
    console.error("Video Generation failure:", err);
    throw err;
  }
}
