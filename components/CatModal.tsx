import React, { useState, useEffect, useRef } from 'react';
import { CatBreedRaw, CatDetails, LoadingState, ChatMessage } from '../types';
import { fetchCatDetails, generateCatImage, chatWithCatExpert, generateThaiSpeech } from '../services/geminiService';
import { AudioConstants, base64ToUint8Array, pcmToAudioBuffer } from '../utils/audioUtils';
import Loader from './Loader';
import LiveTutorModal from './LiveTutorModal';

interface CatModalProps {
  cat: CatBreedRaw;
  onClose: () => void;
}

const CatModal: React.FC<CatModalProps> = ({ cat, onClose }) => {
  const [details, setDetails] = useState<CatDetails | null>(null);
  const [loadingState, setLoadingState] = useState<LoadingState>(LoadingState.LOADING_DETAILS);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  
  // Audio State
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [showLiveTutor, setShowLiveTutor] = useState(false);
  
  // Audio Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize Data
  useEffect(() => {
    const loadData = async () => {
      setLoadingState(LoadingState.LOADING_DETAILS);
      try {
        const data = await fetchCatDetails(cat.nameTh, cat.nameEn);
        setDetails(data);
        setLoadingState(LoadingState.IDLE);
      } catch (e) {
        setLoadingState(LoadingState.ERROR);
      }
    };
    loadData();
    // Cleanup audio on unmount
    return () => stopAudio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat]);

  // Auto scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleGenerateImage = async () => {
    if (loadingState !== LoadingState.IDLE && loadingState !== LoadingState.SUCCESS) return;
    
    setLoadingState(LoadingState.GENERATING_IMAGE);
    try {
      const base64Image = await generateCatImage(cat.nameEn, cat.nameTh);
      setGeneratedImage(base64Image);
      setLoadingState(LoadingState.SUCCESS);
    } catch (e) {
      alert("ไม่สามารถสร้างรูปภาพได้ในขณะนี้ กรุณาลองใหม่");
      setLoadingState(LoadingState.IDLE);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const newMessage: ChatMessage = { role: 'user', text: inputMessage };
    setChatMessages(prev => [...prev, newMessage]);
    setInputMessage('');
    setIsChatting(true);

    try {
        const reply = await chatWithCatExpert(newMessage.text, `${cat.nameTh} (${cat.nameEn})`);
        setChatMessages(prev => [...prev, { role: 'model', text: reply }]);
    } catch (e) {
        console.error(e);
    } finally {
        setIsChatting(false);
    }
  };
  
  const stopAudio = () => {
    if (audioSourceRef.current) {
        try {
            audioSourceRef.current.stop();
        } catch (e) { /* ignore */ }
        audioSourceRef.current = null;
    }
    setIsPlayingAudio(false);
  };

  const handleSpeakToggle = async () => {
    if (isPlayingAudio) {
        // STOP
        stopAudio();
    } else {
        // PLAY
        if (!details) return;
        setAudioLoading(true);
        try {
            // Construct text to read
            const textToRead = `ประวัติของแมว${cat.nameTh}. ${details.history}. ลักษณะเด่น. ${details.appearance}`;
            
            const base64Audio = await generateThaiSpeech(textToRead);
            const pcmData = base64ToUint8Array(base64Audio);
            
            if (!audioContextRef.current) {
                const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
                audioContextRef.current = new AudioContextClass({ sampleRate: AudioConstants.SAMPLE_RATE_OUTPUT });
            }

            const audioCtx = audioContextRef.current!;
            // If context suspended (autoplay policy), resume it
            if (audioCtx.state === 'suspended') {
                await audioCtx.resume();
            }

            const buffer = pcmToAudioBuffer(pcmData, audioCtx);
            const source = audioCtx.createBufferSource();
            source.buffer = buffer;
            source.connect(audioCtx.destination);
            
            source.onended = () => {
                setIsPlayingAudio(false);
                audioSourceRef.current = null;
            };

            source.start(0);
            audioSourceRef.current = source;
            setIsPlayingAudio(true);

        } catch (e) {
            console.error("Audio playback error", e);
            alert("ไม่สามารถเล่นเสียงได้");
        } finally {
            setAudioLoading(false);
        }
    }
  };

  return (
    <>
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      />
      
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col md:flex-row">
        
        {/* Close Button Mobile */}
        <button 
            onClick={onClose}
            className="absolute top-4 right-4 z-10 md:hidden p-2 bg-white/80 rounded-full text-gray-600"
        >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
        </button>

        {/* Left Side: Visuals */}
        <div className="w-full md:w-2/5 bg-gray-50 flex flex-col border-r border-gray-100">
          <div className="relative h-64 md:h-1/2 w-full bg-gradient-to-br from-thai-gold/20 to-cream flex items-center justify-center overflow-hidden">
             {loadingState === LoadingState.GENERATING_IMAGE ? (
                <Loader text="กำลังวาดภาพแมว..." />
             ) : generatedImage ? (
                <img src={generatedImage} alt={cat.nameEn} className="w-full h-full object-cover" />
             ) : (
                <div className="text-center p-6">
                    <span className="text-6xl block mb-2">🐈</span>
                    <p className="text-gray-400 text-sm">รูปภาพจำลอง</p>
                </div>
             )}
          </div>
          
          <div className="p-6 flex-1 flex flex-col justify-center items-center bg-white">
             <h2 className="text-2xl font-bold text-gray-800 mb-1">{cat.nameTh}</h2>
             <p className="text-thai-gold-dark font-medium mb-6">{cat.nameEn}</p>
             
             <button
                onClick={handleGenerateImage}
                disabled={loadingState === LoadingState.GENERATING_IMAGE}
                className={`w-full py-3 px-4 rounded-lg font-semibold shadow-sm transition-all flex items-center justify-center gap-2 mb-3
                    ${generatedImage ? 'bg-gray-100 text-gray-700 hover:bg-gray-200' : 'bg-thai-gold text-white hover:bg-thai-gold-dark'}
                    ${loadingState === LoadingState.GENERATING_IMAGE ? 'opacity-70 cursor-not-allowed' : ''}
                `}
             >
                {generatedImage ? (
                    <>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                        วาดใหม่ (AI)
                    </>
                ) : (
                    <>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" /></svg>
                        สร้างรูปภาพแมวด้วย AI
                    </>
                )}
             </button>
             
             <button
                onClick={() => setShowLiveTutor(true)}
                className="w-full py-3 px-4 rounded-lg font-semibold shadow-sm transition-all flex items-center justify-center gap-2 bg-deep-blue text-white hover:bg-blue-900"
             >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
                </svg>
                คุยสดกับ AI Tutor (Live)
             </button>
             
             <p className="text-xs text-gray-400 mt-2 text-center">Powered by Gemini</p>
          </div>
        </div>

        {/* Right Side: Content */}
        <div className="w-full md:w-3/5 overflow-y-auto max-h-[60vh] md:max-h-auto flex flex-col bg-white">
            <div className="p-6 md:p-8 flex-1">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-gray-400 uppercase tracking-wider">ข้อมูลสายพันธุ์</h3>
                    <div className="flex gap-2">
                        {details && (
                             <button 
                                onClick={handleSpeakToggle}
                                disabled={audioLoading}
                                className={`p-2 rounded-full transition-colors flex items-center justify-center border
                                    ${isPlayingAudio 
                                        ? 'bg-red-50 text-red-500 border-red-200 hover:bg-red-100' 
                                        : 'bg-white text-thai-gold border-gray-200 hover:bg-gray-50'
                                    }
                                `}
                                title={isPlayingAudio ? "Stop Speaking" : "Listen to Description"}
                            >
                                {audioLoading ? (
                                    <div className="w-5 h-5 border-2 border-thai-gold border-t-transparent rounded-full animate-spin"></div>
                                ) : isPlayingAudio ? (
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clipRule="evenodd" />
                                    </svg>
                                ) : (
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.983 5.983 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.414z" clipRule="evenodd" />
                                    </svg>
                                )}
                             </button>
                        )}
                        <button onClick={onClose} className="hidden md:block text-gray-400 hover:text-gray-600 transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {loadingState === LoadingState.LOADING_DETAILS ? (
                    <Loader text="กำลังค้นหาตำราแมว..." />
                ) : loadingState === LoadingState.ERROR ? (
                    <div className="text-red-500 text-center py-10">เกิดข้อผิดพลาดในการโหลดข้อมูล</div>
                ) : details ? (
                    <div className="space-y-6">
                        <section>
                            <h4 className="flex items-center text-thai-gold-dark font-bold text-lg mb-2">
                                📜 ประวัติความเป็นมา
                            </h4>
                            <p className="text-gray-600 leading-relaxed text-sm md:text-base">{details.history}</p>
                        </section>

                        <section>
                            <h4 className="flex items-center text-thai-gold-dark font-bold text-lg mb-2">
                                ✨ ลักษณะเด่น
                            </h4>
                            <p className="text-gray-600 leading-relaxed text-sm md:text-base">{details.appearance}</p>
                        </section>

                        <section>
                            <h4 className="flex items-center text-thai-gold-dark font-bold text-lg mb-2">
                                💖 นิสัยและอารมณ์
                            </h4>
                            <p className="text-gray-600 leading-relaxed text-sm md:text-base">{details.personality}</p>
                        </section>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-100">
                                <h5 className="font-bold text-yellow-800 mb-2 text-sm">🔮 ความเชื่อโบราณ</h5>
                                <p className="text-yellow-900 text-xs md:text-sm">{details.beliefs}</p>
                            </div>
                            <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                                <h5 className="font-bold text-blue-800 mb-2 text-sm">🩺 การดูแลรักษา</h5>
                                <p className="text-blue-900 text-xs md:text-sm">{details.careInstructions}</p>
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>

            {/* Chat Section */}
            <div className="border-t border-gray-100 bg-gray-50 p-4">
                <div className="h-32 overflow-y-auto mb-3 space-y-2 pr-2">
                    {chatMessages.length === 0 && (
                        <p className="text-center text-gray-400 text-xs mt-4">ถามคำถามเกี่ยวกับแมวพันธุ์นี้กับ AI...</p>
                    )}
                    {chatMessages.map((msg, idx) => (
                        <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${msg.role === 'user' ? 'bg-thai-gold text-white rounded-br-none' : 'bg-white border border-gray-200 text-gray-700 rounded-bl-none'}`}>
                                {msg.text}
                            </div>
                        </div>
                    ))}
                    {isChatting && (
                        <div className="flex justify-start">
                            <div className="bg-white border border-gray-200 px-3 py-2 rounded-2xl rounded-bl-none">
                                <span className="flex space-x-1">
                                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></span>
                                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></span>
                                </span>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
                <form onSubmit={handleSendMessage} className="relative">
                    <input
                        type="text"
                        value={inputMessage}
                        onChange={(e) => setInputMessage(e.target.value)}
                        placeholder="เช่น แมวชนิดนี้ดุไหม?"
                        className="w-full pl-4 pr-12 py-2 rounded-full border border-gray-300 focus:outline-none focus:border-thai-gold focus:ring-1 focus:ring-thai-gold text-sm"
                    />
                    <button 
                        type="submit"
                        disabled={!inputMessage.trim() || isChatting}
                        className="absolute right-1 top-1 bottom-1 bg-thai-gold text-white rounded-full w-8 h-8 flex items-center justify-center hover:bg-thai-gold-dark disabled:opacity-50 transition-colors"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                        </svg>
                    </button>
                </form>
            </div>
        </div>
      </div>
      
      {/* Live Tutor Modal */}
      {showLiveTutor && (
          <LiveTutorModal cat={cat} onClose={() => setShowLiveTutor(false)} />
      )}
    </div>
    </>
  );
};

export default CatModal;