import { useEffect, useState, useCallback } from "react";
import Vapi from "@vapi-ai/web";
import type { VoiceHookResult } from "./use-dograh";

const vapi = new Vapi(
  process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY || ""
);
const squadId =
  process.env.NEXT_PUBLIC_VAPI_SQUAD_ID ||
  "cea37809-879a-4353-ae05-572ca096ad43";

export function useVapi(): VoiceHookResult {
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected,  setIsConnected]  = useState(false);
  const [transcript,   setTranscript]   = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    vapi.on("call-start", () => {
      setIsConnecting(false);
      setIsConnected(true);
    });

    vapi.on("call-end", () => {
      setIsConnecting(false);
      setIsConnected(false);
      setTranscript("");
    });

    vapi.on("message", (message: any) => {
      if (message.type === "transcript" && message.transcriptType === "final") {
        setTranscript((prev) => prev + " " + message.text);
      }
    });

    vapi.on("error", (error: any) => {
      console.error("[Vapi] Error:", error);
      setError(error?.error?.message || error?.message || "Vapi call failed");
      setIsConnecting(false);
      setIsConnected(false);
    });

    return () => {
      vapi.removeAllListeners();
    };
  }, []);

  const startCall = useCallback(async (
    assistantId: string,
    metadata: Record<string, string> = {}
  ) => {
    setIsConnecting(true);
    setTranscript("");
    setError(null);
    try {
      if (!process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY) {
        throw new Error("Vapi public key is not configured");
      }
      if (!squadId && !assistantId) {
        throw new Error("Vapi squad ID or assistant ID is required");
      }
      await vapi.start(squadId ? undefined : assistantId, undefined, squadId || undefined);
    } catch (error) {
      console.error("[Vapi] Failed to start call:", error);
      setError(error instanceof Error ? error.message : "Vapi call failed");
      setIsConnecting(false);
    }
  }, []);

  const endCall = useCallback(() => {
    vapi.stop();
  }, []);

  return { isConnecting, isConnected, transcript, startCall, endCall };
}
