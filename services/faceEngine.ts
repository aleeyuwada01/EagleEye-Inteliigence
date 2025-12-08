
import { Suspect, SearchResult, Biometrics } from '../types';
import { db } from './db';
import { FacePlusPlusService } from './facepp';
import { GoogleGenAI } from "@google/genai";

// Module C: Logic Processor
// Handles the "Relative Finder" logic based on thresholds

// Updated to return both matches and biometric telemetry
export const searchCriminalDatabase = async (imageFile: File, deepSearch: boolean): Promise<{ results: SearchResult[], telemetry: Biometrics }> => {
    // Check credentials first
    const settings = localStorage.getItem('eagleeye_settings');
    if (!settings) {
        throw new Error("System Offline. API Credentials Missing. Please configure in Settings.");
    }

    try {
        // 1. Detect & Analyze (Get real attributes)
        const { token, attributes } = await FacePlusPlusService.detectFaceAndAnalyze(imageFile);
        
        // 2. Search against DB
        const response = await FacePlusPlusService.searchFace(token);
        
        // 3. Process Logic
        const results: SearchResult[] = [];
        // Face++ returns thresholds dynamically
        const thresholds = response.thresholds || { "1e-3": 62.3, "1e-5": 73.9 }; 
        const candidates = response.results || [];

        const localSuspects = db.getSuspects();

        for (const candidate of candidates) {
            const confidence = candidate.confidence;
            const faceToken = candidate.face_token;
            
            // Find suspect details locally
            let suspect = localSuspects.find(s => s.faceToken === faceToken);
            
            // If not found locally (maybe added via crawler directly to Face++ but not synced to local JSON)
            if (!suspect) {
                suspect = {
                    faceToken: faceToken,
                    name: "Unknown Subject",
                    crime: "Unidentified - Database Match",
                    nin: "UNKNOWN",
                    location: "Unknown",
                    imageUrl: "https://via.placeholder.com/150",
                    sourceUrl: "Face++ Index"
                };
            }

            let matchType: 'EXACT' | 'RELATIVE' | 'NONE' = 'NONE';

            // LOGIC FROM PROMPT
            if (confidence > thresholds['1e-5']) {
                matchType = 'EXACT';
            } else if (confidence > thresholds['1e-3']) {
                matchType = 'RELATIVE';
            }

            if (matchType !== 'NONE') {
                results.push({
                    suspect,
                    confidence,
                    matchType
                });
            }
        }

        // Map Face++ attributes to our Biometrics type
        const telemetry: Biometrics = {
            gender: attributes.gender,
            age: attributes.age,
            emotion: attributes.emotion
        };

        return {
            results: results.sort((a, b) => b.confidence - a.confidence),
            telemetry
        };

    } catch (error: any) {
        console.error("Face++ Search Failed:", error);
        if (error.message.includes("No face detected")) {
            throw new Error("Target acquisition failed: No distinguishable face found in image.");
        }
        throw error;
    }
};

// Gemini API Integration
export const analyzeSuspectImage = async (base64Image: string): Promise<string> => {
    if (!process.env.API_KEY) return "System Error: Neural Engine (Gemini) API Key missing.";

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const model = "gemini-2.5-flash"; 
        
        // Ensure base64 is clean
        const data = base64Image.includes(',') ? base64Image.split(',')[1] : base64Image;

        const response = await ai.models.generateContent({
            model: model,
            contents: {
                parts: [
                    { inlineData: { mimeType: 'image/jpeg', data: data } },
                    { text: "Perform a forensic facial analysis. List: Estimated Age, Distinctive Features, Gender, Expression, Potential Heritage. Format as brief intel report. No PII." }
                ]
            }
        });

        return response.text;
    } catch (e) {
        console.error("Intelligence Analysis Failed", e);
        return "Analysis Unavailable: Neural Link Down.";
    }
};
