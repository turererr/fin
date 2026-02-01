
import React, { useState, useCallback, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom/client';
import { GoogleGenAI, Type } from "@google/genai";

// --- КОНСТАНТЫ ИГРЫ ---
const CHALLENGES = [
  { id: '1', title: 'Ак Калпак', description: 'Найдите гостя в белом калпаке. Символ наших гор!', target: 'a person wearing a white Kyrgyz hat called Ak-Kalpak', points: 100 },
  { id: '2', title: 'Боорсоки', description: 'Найдите тарелку с пышными боорсоками на столе.', target: 'traditional Kyrgyz fried dough balls called boorsoks', points: 150 },
  { id: '3', title: 'Улыбка Тоя', description: 'Сфотографируйте самого счастливого гостя!', target: 'a person with a very wide, happy smile', points: 100 },
  { id: '4', title: 'Комуз', description: 'Найдите музыкальный инструмент комуз.', target: 'a Kyrgyz musical instrument called Komuz', points: 300 },
  { id: '5', title: 'Чайная церемония', description: 'Поймайте момент разлива чая в пиалу.', target: 'pouring tea into a piala (traditional cup)', points: 200 }
];

// --- ЛОГИКА ИИ ---
const getAIResponse = async (prompt: string, isJson: boolean = true) => {
  const apiKey = process.env.API_KEY;
  if (!apiKey || apiKey === 'undefined') return { error: 'CONFIG_ERROR' };

  try {
    const ai = new GoogleGenAI({ apiKey });
    const config: any = {
      systemInstruction: "Ты — мудрый кыргызский Аксакал на тое. Отвечай тепло, кратко, используй пословицы. Твоя задача — проводить викторину или отвечать на вопросы о традициях.",
    };

    if (isJson) {
      config.responseMimeType = 'application/json';
      config.responseSchema = {
        type: Type.OBJECT,
        properties: {
          text: { type: Type.STRING },
          isCorrect: { type: Type.BOOLEAN, nullable: true }
        },
        required: ['text']
      };
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ parts: [{ text: prompt }] }],
      config
    });

    return isJson ? JSON.parse(response.text || '{}') : response.text;
  } catch (err) {
    console.error(err);
    return null;
  }
};

// --- КОМПОНЕНТ КАМЕРЫ ---
const Camera: React.FC<{ onCapture: (b64: string) => void; isProcessing: boolean }> = ({ onCapture, isProcessing }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      .then(stream => { if (videoRef.current) videoRef.current.srcObject = stream; })
      .catch(err => console.error(err));
    return () => (videoRef.current?.srcObject as MediaStream)?.getTracks().forEach(t => t.stop());
  }, []);

  const capture = () => {
    if (videoRef.current && canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      ctx?.drawImage(videoRef.current, 0, 0);
      onCapture(canvasRef.current.toDataURL('image/jpeg', 0.8).split(',')[1]);
    }
  };

  return (
    <div className="relative w-full aspect-square max-w-sm mx-auto rounded-[2rem] overflow-hidden shadow-2xl bg-black border-4 border-white/10">
      <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
      <canvas ref={canvasRef} className="hidden" />
      {isProcessing && (
        <div className="absolute inset-0 bg-white/80 backdrop-blur-md flex flex-col items-center justify-center">
          <div className="w-12 h-12 border-4 border-[#C41E3A] border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="font-black text-[10px] tracking-widest uppercase">ИИ думает...</p>
        </div>
      )}
      {!isProcessing && (
        <button onClick={capture} className="absolute bottom-6 left-1/2 -translate-x-1/2 w-20 h-20 rounded-full border-4 border-white bg-white/20 backdrop-blur-sm flex items-center justify-center active:scale-90 transition-transform">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-[#C41E3A] text-2xl">
            <i className="fas fa-camera"></i>
          </div>
        </button>
      )}
    </div>
  );
};

// --- ОСНОВНОЕ ПРИЛОЖЕНИЕ ---
const App: React.FC = () => {
  const [view, setView] = useState<'home' | 'game' | 'quiz' | 'invite' | 'result'>('home');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [isBusy, setIsBusy] = useState(false);
  const [status, setStatus] = useState<any>(null);
  const [quizText, setQuizText] = useState('Нажми на кнопку, чтобы получить вопрос от Аксакала!');

  const startQuiz = async () => {
    setIsBusy(true);
    const res = await getAIResponse("Придумай один интересный вопрос про кыргызские традиции для гостей на тое. Очень кратко.");
    setQuizText(res?.text || "Произошла ошибка, попробуй позже.");
    setIsBusy(false);
  };

  const handleCapture = async (b64: string) => {
    setIsBusy(true);
    setStatus(null);
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      setStatus({ isError: true, message: "API_KEY не настроен!" });
      setIsBusy(false);
      return;
    }
    
    try {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: { parts: [{ inlineData: { mimeType: 'image/jpeg', data: b64 } }, { text: `Проверь на фото: ${CHALLENGES[currentIndex].target}. JSON: {"found": boolean, "message": "текст"}` }] },
        config: { responseMimeType: 'application/json' }
      });
      const res = JSON.parse(response.text || '{}');
      setStatus(res);
      if (res.found) setScore(s => s + CHALLENGES[currentIndex].points);
    } catch (e) {
      setStatus({ isError: true, message: "Ошибка связи с ИИ." });
    }
    setIsBusy(false);
  };

  return (
    <div className="min-h-screen max-w-md mx-auto p-6 flex flex-col bg-white font-sans text-gray-900">
      <header className="mb-8 text-center pt-4">
        <button onClick={() => setView('home')} className="text-xl font-black tracking-[0.3em] text-[#C41E3A] uppercase">TOY VISION</button>
        <div className="h-1 w-8 bg-[#C41E3A] mx-auto mt-2 rounded-full opacity-20"></div>
      </header>

      <main className="flex-1">
        {view === 'home' && (
          <div className="py-12 text-center space-y-8 animate-fadeIn">
            <div className="space-y-2">
              <h2 className="text-6xl font-black italic tracking-tighter leading-none">ТОЙ<br/><span className="text-[#C41E3A]">QUEST</span></h2>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Интерактивный праздник</p>
            </div>
            
            <div className="grid grid-cols-1 gap-4 w-full">
              <button onClick={() => setView('game')} className="w-full py-5 bg-[#C41E3A] text-white font-black rounded-3xl shadow-lg active:scale-95 transition-all text-[11px] uppercase tracking-widest">
                <i className="fas fa-camera-retro mr-2"></i> Охота за сокровищами
              </button>
              <button onClick={() => { setView('quiz'); startQuiz(); }} className="w-full py-5 bg-gray-900 text-white font-black rounded-3xl shadow-lg active:scale-95 transition-all text-[11px] uppercase tracking-widest">
                <i className="fas fa-comment-dots mr-2"></i> Суроо-Жооп (ИИ Викторина)
              </button>
              <button onClick={() => setView('invite')} className="w-full py-5 bg-white text-gray-900 border-2 border-gray-900 font-black rounded-3xl active:scale-95 transition-all text-[11px] uppercase tracking-widest">
                <i className="fas fa-qrcode mr-2"></i> Поделиться игрой
              </button>
            </div>
          </div>
        )}

        {view === 'game' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex justify-between items-end px-2">
              <div className="space-y-1">
                <p className="text-[10px] font-black text-gray-300 uppercase tracking-widest">Миссия {currentIndex + 1}</p>
                <p className="text-xl font-black">{CHALLENGES[currentIndex].title}</p>
              </div>
              <div className="text-right"><p className="text-xl font-black text-[#C41E3A]">{score}</p></div>
            </div>
            <div className="p-5 bg-gray-50 rounded-[1.5rem] border border-gray-100 text-center">
              <p className="text-[11px] font-bold text-gray-400 italic">"{CHALLENGES[currentIndex].description}"</p>
            </div>
            <Camera onCapture={handleCapture} isProcessing={isBusy} />
            {status && (
              <div className={`p-6 rounded-[2rem] border-2 text-center animate-fadeIn ${status.found ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
                <p className="font-black uppercase text-[10px] tracking-widest mb-4">{status.message}</p>
                {status.found ? (
                  <button onClick={() => { if(currentIndex < CHALLENGES.length - 1) { setCurrentIndex(c => c + 1); setStatus(null); } else setView('result'); }} className="w-full py-4 bg-gray-900 text-white rounded-xl font-black text-[10px] uppercase">Далее</button>
                ) : (
                  <button onClick={() => setStatus(null)} className="w-full py-4 bg-white border border-gray-200 text-gray-400 rounded-xl font-black text-[10px] uppercase">Еще раз</button>
                )}
              </div>
            )}
          </div>
        )}

        {view === 'quiz' && (
          <div className="space-y-8 animate-fadeIn text-center py-10">
            <div className="w-24 h-24 bg-[#C41E3A]/10 rounded-full mx-auto flex items-center justify-center mb-6">
              <i className="fas fa-user-tie text-4xl text-[#C41E3A]"></i>
            </div>
            <div className="p-8 bg-gray-50 rounded-[2.5rem] relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[8px] font-black px-3 py-1 rounded-full uppercase tracking-widest">Аксакал говорит:</div>
              {isBusy ? (
                <div className="flex justify-center py-4"><div className="w-6 h-6 border-2 border-[#C41E3A] border-t-transparent rounded-full animate-spin"></div></div>
              ) : (
                <p className="text-lg font-black leading-tight text-gray-800">{quizText}</p>
              )}
            </div>
            <div className="space-y-4 pt-6">
              <button onClick={startQuiz} className="w-full py-5 bg-[#C41E3A] text-white font-black rounded-3xl shadow-lg active:scale-95 transition-all text-[11px] uppercase tracking-widest">Другой вопрос</button>
              <button onClick={() => setView('home')} className="w-full py-5 text-gray-400 font-black text-[10px] uppercase tracking-widest">Назад в меню</button>
            </div>
          </div>
        )}

        {view === 'invite' && (
          <div className="py-12 text-center space-y-8 animate-fadeIn">
            <div className="space-y-2">
              <h2 className="text-4xl font-black uppercase tracking-tighter">Чакыруу</h2>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Сканируй, чтобы играть вместе!</p>
            </div>
            <div className="p-6 bg-white border-8 border-gray-50 rounded-[2.5rem] shadow-xl inline-block">
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(window.location.href)}`} 
                alt="QR Code" 
                className="w-48 h-48"
              />
            </div>
            <button onClick={() => setView('home')} className="w-full py-5 text-gray-400 font-black text-[10px] uppercase tracking-widest">Назад в меню</button>
          </div>
        )}

        {view === 'result' && (
          <div className="py-20 text-center space-y-8 animate-fadeIn">
            <h2 className="text-7xl font-black italic text-gray-900 uppercase">ФИНИШ!</h2>
            <div className="text-[8rem] font-black leading-none text-[#C41E3A]">{score}</div>
            <button onClick={() => window.location.reload()} className="w-full py-6 border-4 border-gray-900 rounded-full font-black uppercase text-[11px] tracking-widest">Заново</button>
          </div>
        )}
      </main>

      <footer className="mt-auto py-8 text-[8px] font-black text-gray-200 text-center uppercase tracking-[0.4em]">
        Toy Vision Heritage Edition
      </footer>
    </div>
  );
};

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<App />);
