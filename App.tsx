
import React, { useState, useCallback, useEffect } from 'react';
import { CHALLENGES as DEFAULT_CHALLENGES } from './constants';
import { AppView, GameState, Challenge } from './types';
import Camera from './components/Camera';
import { verifyChallenge } from './services/geminiService';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>('home');
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [state, setState] = useState<GameState>({
    score: 0,
    currentChallengeIndex: 0,
    isVerifying: false,
    lastResult: null,
  });

  const fromUrlSafeBase64 = (base64: string) => {
    try {
      const safeBase64 = base64.trim().replace(/-/g, '+').replace(/_/g, '/');
      const binString = atob(safeBase64);
      const bytes = Uint8Array.from(binString, (m) => m.charCodeAt(0));
      return new TextDecoder().decode(bytes);
    } catch (e) { return null; }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const configData = params.get('config');
    if (configData) {
      const raw = fromUrlSafeBase64(configData);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          setChallenges(parsed);
          localStorage.setItem('toy_challenges', JSON.stringify(parsed));
          window.history.replaceState({}, document.title, window.location.origin + window.location.pathname);
        } catch (e) { loadLocalData(); }
      } else { loadLocalData(); }
    } else { loadLocalData(); }
  }, []);

  const loadLocalData = () => {
    const saved = localStorage.getItem('toy_challenges');
    if (saved) {
      try { setChallenges(JSON.parse(saved)); } catch (e) { setChallenges(DEFAULT_CHALLENGES); }
    } else { setChallenges(DEFAULT_CHALLENGES); }
  };

  const handleCapture = useCallback(async (base64: string) => {
    const current = challenges[state.currentChallengeIndex];
    if (!current) return;
    setState(prev => ({ ...prev, isVerifying: true, lastResult: null }));
    const result = await verifyChallenge(base64, current.target);
    setState(prev => ({
      ...prev,
      score: result.found ? prev.score + current.points : prev.score,
      isVerifying: false,
      lastResult: { found: result.found, message: result.message }
    }));
  }, [challenges, state.currentChallengeIndex]);

  const progress = challenges.length > 0 ? (state.currentChallengeIndex / challenges.length) * 100 : 0;

  return (
    <div className="min-h-screen flex flex-col items-center max-w-lg mx-auto p-6 font-sans bg-white selection:bg-[#C41E3A] selection:text-white">
      <header className="w-full flex flex-col items-center mb-8 pt-4">
        <h1 className="text-xl font-black tracking-[0.2em] uppercase text-[#C41E3A]">TOY VISION</h1>
        <div className="h-0.5 w-10 bg-[#C41E3A] mt-2 opacity-30"></div>
      </header>

      <main className="w-full flex-1">
        {view === 'home' && (
          <div className="flex flex-col items-center text-center space-y-12 animate-fadeIn py-12">
            <div className="space-y-4">
              <h2 className="text-5xl font-black text-gray-900 leading-none tracking-tight">
                ТОЙ<br/><span className="text-[#C41E3A]">ОХОТА</span>
              </h2>
              <p className="text-gray-400 font-bold text-sm uppercase tracking-widest">Найди всё и победи!</p>
            </div>
            <button onClick={() => setView('game')} className="w-full max-w-xs py-6 bg-[#C41E3A] text-white text-xs font-black tracking-[0.3em] rounded-[2rem] shadow-[0_15px_40px_rgba(196,30,58,0.25)] active:scale-95 transition-all">
              НАЧАТЬ
            </button>
          </div>
        )}

        {view === 'game' && challenges.length > 0 && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex justify-between items-end px-2">
               <div className="space-y-1">
                 <div className="text-[10px] font-black text-gray-300 uppercase tracking-widest">Миссия</div>
                 <div className="text-lg font-black text-gray-900">{state.currentChallengeIndex + 1} / {challenges.length}</div>
               </div>
               <div className="text-right space-y-1">
                 <div className="text-[10px] font-black text-gray-300 uppercase tracking-widest">Счет</div>
                 <div className="text-lg font-black text-[#C41E3A]">{state.score}</div>
               </div>
            </div>
            
            <div className="h-1.5 w-full bg-gray-50 rounded-full overflow-hidden shadow-inner">
              <div className="h-full bg-[#C41E3A] transition-all duration-700 ease-out" style={{ width: `${progress}%` }}></div>
            </div>

            <div className="py-8 text-center px-6 bg-gray-50 rounded-[2.5rem] border border-gray-100 shadow-sm">
              <h2 className="text-2xl font-black text-gray-900 uppercase tracking-tight">{challenges[state.currentChallengeIndex]?.title}</h2>
              <p className="text-xs font-bold text-gray-400 mt-2 leading-relaxed">{challenges[state.currentChallengeIndex]?.description}</p>
            </div>

            <Camera onCapture={handleCapture} isProcessing={state.isVerifying} />

            {state.lastResult && (
              <div className={`p-8 border-2 flex flex-col items-center gap-6 animate-fadeIn rounded-[2.5rem] ${state.lastResult.found ? 'border-green-100 bg-green-50/50' : 'border-red-50 bg-red-50/30'}`}>
                <p className="text-sm text-center font-black text-gray-800 leading-relaxed uppercase tracking-wider">{state.lastResult.message}</p>
                {state.lastResult.found ? (
                  <button onClick={() => { if(state.currentChallengeIndex < challenges.length - 1) setState(prev => ({...prev, currentChallengeIndex: prev.currentChallengeIndex+1, lastResult: null})); else setView('result'); }} className="w-full py-5 bg-gray-900 text-white text-[10px] tracking-[0.2em] font-black rounded-2xl shadow-xl active:scale-95 transition-all uppercase">Следующая цель</button>
                ) : (
                  <button onClick={() => setState(prev => ({...prev, lastResult: null}))} className="w-full py-5 bg-gray-100 text-gray-500 text-[10px] tracking-[0.2em] font-black rounded-2xl active:scale-95 transition-all uppercase">Попробовать еще</button>
                )}
              </div>
            )}
          </div>
        )}

        {view === 'result' && (
          <div className="text-center space-y-12 py-16 animate-fadeIn">
            <div className="space-y-4">
              <div className="inline-block px-4 py-1.5 bg-[#C41E3A]/5 text-[#C41E3A] text-[10px] font-black rounded-full uppercase tracking-widest">Финиш!</div>
              <h2 className="text-6xl font-black text-gray-900 tracking-tighter italic">УРА-А!</h2>
            </div>
            <div className="relative inline-block">
              <div className="text-[10rem] font-black text-gray-900 leading-none tabular-nums tracking-tighter">{state.score}</div>
              <div className="absolute -top-4 -right-8 bg-[#C41E3A] text-white text-[10px] font-black px-3 py-1 rounded-full uppercase">Баллов</div>
            </div>
            <button onClick={() => { setState({score:0, currentChallengeIndex:0, isVerifying:false, lastResult:null}); setView('home'); }} className="w-full max-w-xs py-6 border-4 border-gray-900 text-[10px] tracking-[0.3em] font-black rounded-[2rem] hover:bg-gray-900 hover:text-white transition-all uppercase">Заново</button>
          </div>
        )}
      </main>

      <footer className="w-full py-10 flex justify-center items-center mt-auto opacity-10 hover:opacity-100 transition-opacity">
        <button onClick={() => setView('editor')} className="text-[9px] tracking-[0.5em] uppercase font-black text-gray-500">Настройки</button>
      </footer>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fadeIn { animation: fadeIn 0.8s cubic-bezier(0.19, 1, 0.22, 1) forwards; }
        ::-webkit-scrollbar { width: 0px; }
      `}</style>
    </div>
  );
};

export default App;
