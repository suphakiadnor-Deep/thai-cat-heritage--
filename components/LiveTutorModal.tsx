import React, { useEffect, useRef, useState } from 'react';
import { ai } from '../services/geminiService';
import { AudioConstants, base64ToUint8Array, float32To16BitPCMBase64, pcmToAudioBuffer } from '../utils/audioUtils';
import { CatBreedRaw } from '../types';
import { LiveServerMessage, Modality } from '@google/genai';

interface LiveTutorModalProps {
  cat: CatBreedRaw;
  onClose: () => void;
}

const LiveTutorModal: React.FC<LiveTutorModalProps> = ({ cat, onClose }) => {
  const [status, setStatus] = useState<'connecting' | 'listening' | 'speaking' | 'error'>('connecting');
  const [errorMessage, setErrorMessage] = useState('');
  
  // Refs for Audio management
  const audioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  
  // Cleanup function
  const cleanup = () => {
    // Stop all playing audio
    if (sourcesRef.current) {
        sourcesRef.current.forEach(source => {
            try { source.stop(); } catch(e) {}
        });
        sourcesRef.current.clear();
    }

    // Stop mic stream
    if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
    }

    // Disconnect nodes
    if (inputSourceRef.current) inputSourceRef.current.disconnect();
    if (processorRef.current) processorRef.current.disconnect();
    
    // Close context
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
    }
  };

  useEffect(() => {
    let active = true;

    const startSession = async () => {
      try {
        // Init Audio Contexts
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        audioContextRef.current = new AudioContextClass({ sampleRate: AudioConstants.SAMPLE_RATE_OUTPUT });
        nextStartTimeRef.current = audioContextRef.current.currentTime;

        // Get Mic
        const stream = await navigator.mediaDevices.getUserMedia({ audio: {
            sampleRate: AudioConstants.SAMPLE_RATE_INPUT,
            channelCount: 1
        }});
        streamRef.current = stream;

        const sessionPromise = ai.live.connect({
            model: 'gemini-2.5-flash-native-audio-preview-09-2025',
            config: {
                responseModalities: [Modality.AUDIO],
                systemInstruction: `You are an expert Thai Cat Tutor. 
                You are teaching a student about the ${cat.nameTh} (${cat.nameEn}) breed.
                Speak in Thai. Be friendly, encouraging, and answer questions briefly.
                If the user is silent, introduce an interesting fact about this cat.`,
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } }
                }
            },
            callbacks: {
                onopen: () => {
                    if (!active) return;
                    setStatus('listening');
                    
                    // Setup Mic processing
                    if (!audioContextRef.current) return;
                    
                    // Note: Create a separate input context if sample rates differ significantly 
                    // or just use the main one if supported. Ideally input context should match 16k if possible, 
                    // but browser usually handles resampling. We will do manual resampling if needed or rely on context.
                    // For simplicity, we use the same context but handling the buffer carefully.
                    
                    const micContext = new AudioContextClass({ sampleRate: AudioConstants.SAMPLE_RATE_INPUT });
                    const source = micContext.createMediaStreamSource(stream);
                    const processor = micContext.createScriptProcessor(4096, 1, 1);
                    
                    processor.onaudioprocess = (e) => {
                        const inputData = e.inputBuffer.getChannelData(0);
                        const base64Audio = float32To16BitPCMBase64(inputData);
                        
                        sessionPromise.then(session => {
                            session.sendRealtimeInput({
                                media: {
                                    mimeType: 'audio/pcm;rate=16000',
                                    data: base64Audio
                                }
                            });
                        });
                    };

                    source.connect(processor);
                    processor.connect(micContext.destination);

                    inputSourceRef.current = source;
                    processorRef.current = processor;
                },
                onmessage: async (msg: LiveServerMessage) => {
                    if (!active || !audioContextRef.current) return;

                    const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                    if (audioData) {
                        setStatus('speaking');
                        const pcmData = base64ToUint8Array(audioData);
                        const audioBuffer = pcmToAudioBuffer(pcmData, audioContextRef.current);
                        
                        // Schedule playback
                        const source = audioContextRef.current.createBufferSource();
                        source.buffer = audioBuffer;
                        source.connect(audioContextRef.current.destination);
                        
                        const currentTime = audioContextRef.current.currentTime;
                        const startTime = Math.max(currentTime, nextStartTimeRef.current);
                        
                        source.start(startTime);
                        nextStartTimeRef.current = startTime + audioBuffer.duration;
                        
                        sourcesRef.current.add(source);
                        source.onended = () => {
                            sourcesRef.current.delete(source);
                            if (sourcesRef.current.size === 0) setStatus('listening');
                        };
                    }
                    
                    if (msg.serverContent?.interrupted) {
                         sourcesRef.current.forEach(s => s.stop());
                         sourcesRef.current.clear();
                         nextStartTimeRef.current = 0;
                         setStatus('listening');
                    }
                },
                onclose: () => {
                    console.log("Session closed");
                },
                onerror: (err) => {
                    console.error("Session error", err);
                    setErrorMessage("เกิดข้อผิดพลาดในการเชื่อมต่อ");
                    setStatus('error');
                }
            }
        });
      } catch (err) {
        console.error("Setup error", err);
        setErrorMessage("ไม่สามารถเข้าถึงไมโครโฟนได้");
        setStatus('error');
      }
    };

    startSession();

    return () => {
      active = false;
      cleanup();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-md">
       <div className="w-full max-w-md p-8 flex flex-col items-center text-center relative">
          <button 
            onClick={onClose}
            className="absolute top-0 right-4 text-white/50 hover:text-white transition-colors"
          >
             <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
             </svg>
          </button>

          <div className="mb-8 relative">
              <div className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-500
                ${status === 'speaking' ? 'bg-thai-gold shadow-[0_0_50px_rgba(212,175,55,0.6)] scale-110' : 
                  status === 'listening' ? 'bg-blue-600 shadow-[0_0_30px_rgba(37,99,235,0.4)] animate-pulse' : 
                  'bg-gray-700'}
              `}>
                  <span className="text-6xl">
                    {status === 'speaking' ? '🔊' : status === 'listening' ? '👂' : '...'}
                  </span>
              </div>
          </div>

          <h2 className="text-2xl font-bold text-white mb-2">
            AI Tutor: {cat.nameTh}
          </h2>
          
          <p className="text-gray-300 mb-8 h-6">
            {status === 'connecting' && "กำลังเชื่อมต่อ..."}
            {status === 'listening' && "กำลังฟังคุณอยู่..."}
            {status === 'speaking' && "AI กำลังพูด..."}
            {status === 'error' && errorMessage}
          </p>

          <div className="bg-white/10 rounded-xl p-4 text-sm text-gray-400 w-full">
             💡 ลองถามว่า: "แมวชนิดนี้มีนิสัยอย่างไร?" หรือ "ต้องดูแลเป็นพิเศษไหม?"
          </div>

          <button 
            onClick={onClose}
            className="mt-8 px-8 py-2 rounded-full border border-white/20 text-white hover:bg-white/10 transition-colors"
          >
             จบการสนทนา
          </button>
       </div>
    </div>
  );
};

export default LiveTutorModal;