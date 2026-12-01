import React, { useState, useEffect, useRef } from 'react';
import { 
  Shield, Users, AlertTriangle, Clock, FileText, Settings, 
  LogOut, Plus, Trash2, CheckCircle2, ChevronRight, Search, 
  Lock, RefreshCw, Download, Upload, UserCheck, Award, Eye, Bell, X,
  Sliders, Database, Terminal, Check
} from 'lucide-react';

function TopographyBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    let step = 0;
    const render = () => {
      step += 0.003;
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.lineWidth = 1;

      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        const yOffset = height * 0.15 * i + Math.sin(step + i) * 30;
        for (let x = 0; x < width; x += 40) {
          const y = yOffset + Math.cos(x * 0.003 + step * 0.8) * 40 + Math.sin(x * 0.001 - step) * 20;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas 
      ref={canvasRef} 
      className="fixed inset-0 pointer-events-none z-0" 
    />
  );
}

const INITIAL_HELPERS = [
  { id: 1, name: 'Nikita_Belov', discord: 'nikita#1111', role: 'Хелпер', lastPromo: new Date(Date.now() - 4 * 86400000).toISOString(), warningUntil: null, notes: 'Отличный актив, много репортов закрывает.' },
  { id: 2, name: 'Alex_Draghill', discord: 'alex#2222', role: 'Старший хелпер', lastPromo: new Date(Date.now() - 8 * 86400000).toISOString(), warningUntil: new Date(Date.now() + 2 * 86400000).toISOString(), notes: 'Был выговор за задержку ответов, исправляется.' },
  { id: 3, name: 'Dmitry_Smirnov', discord: 'dmitry#3333', role: 'Хелпер', lastPromo: new Date(Date.now() - 1 * 86400000).toISOString(), warningUntil: null, notes: 'Новичок, проходит стажировку.' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [currentUserRole, setCurrentUserRole] = useState('Следящий за происходящим');

  const [helpers, setHelpers] = useState(() => {
    const saved = localStorage.getItem('helper_hub_data_v3');
    return saved ? JSON.parse(saved) : INITIAL_HELPERS;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedHelper, setSelectedHelper] = useState(null);
  const [newNoteText, setNewNoteText] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [warningDays, setWarningDays] = useState('3');
  const [targetHelperId, setTargetHelperId] = useState(null);
  const [successToast, setSuccessToast] = useState('');

  const [newHelperName, setNewHelperName] = useState('');
  const [newHelperDiscord, setNewHelperDiscord] = useState('');
  const [newHelperRole, setNewHelperRole] = useState('Хелпер');

  useEffect(() => {
    localStorage.setItem('helper_hub_data_v3', JSON.stringify(helpers));
  }, [helpers]);

  const showNotification = (msg) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(''), 3000);
  };

  const addHelper = (e) => {
    e.preventDefault();
    if (!newHelperName.trim()) return;
    const item = {
      id: Date.now(),
      name: newHelperName.trim(),
      discord: newHelperDiscord.trim() || 'discord#0000',
      role: newHelperRole,
      lastPromo: new Date().toISOString(),
      warningUntil: null,
      notes: 'Создан в системе.'
    };
    setHelpers([item, ...helpers]);
    setNewHelperName('');
    setNewHelperDiscord('');
    setShowAddModal(false);
    showNotification('Хелпер успешно добавлен в состав!');
  };

  const deleteHelper = (id) => {
    if (window.confirm('Удалить хелпера из состава?')) {
      setHelpers(helpers.filter(h => h.id !== id));
      if (selectedHelper?.id === id) setSelectedHelper(null);
      showNotification('Хелпер удален.');
    }
  };

  const promoteHelper = (id) => {
    setHelpers(helpers.map(h => {
      if (h.id === id) {
        return { ...h, lastPromo: new Date().toISOString() };
      }
      return h;
    }));
    showNotification('Таймер повышения сброшен!');
  };

  const issueWarning = (e) => {
    e.preventDefault();
    if (!targetHelperId) return;
    const days = parseInt(warningDays) || 3;
    const untilDate = new Date(Date.now() + days * 86400000).toISOString();
    setHelpers(helpers.map(h => {
      if (h.id === targetHelperId) {
        return { ...h, warningUntil: untilDate };
      }
      return h;
    }));
    setShowWarningModal(false);
    setTargetHelperId(null);
    showNotification('Выговор успешно выдан!');
  };

  const removeWarning = (id) => {
    setHelpers(helpers.map(h => {
      if (h.id === id) {
        return { ...h, warningUntil: null };
      }
      return h;
    }));
    showNotification('Выговор снят!');
  };

  const addNote = (id) => {
    if (!newNoteText.trim()) return;
    setHelpers(helpers.map(h => {
      if (h.id === id) {
        const timestamp = new Date().toLocaleDateString('ru-RU');
        const updatedNotes = h.notes ? `${h.notes}\n[${timestamp}] ${newNoteText.trim()}` : `[${timestamp}] ${newNoteText.trim()}`;
        const updated = { ...h, notes: updatedNotes };
        if (selectedHelper?.id === id) setSelectedHelper(updated);
        return updated;
      }
      return h;
    }));
    setNewNoteText('');
    showNotification('Заметка добавлена в досье!');
  };

  const exportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(helpers, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "helper_hub_backup.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showNotification('Резервная копия скачана!');
  };

  const importData = (event) => {
    const fileReader = new FileReader();
    if (event.target.files[0]) {
      fileReader.readAsText(event.target.files[0], "UTF-8");
      fileReader.onload = (e) => {
        try {
          const parsed = JSON.parse(e.target.result);
          setHelpers(parsed);
          showNotification('База успешно импортирована!');
        } catch (err) {
          alert('Ошибка при чтении JSON файла');
        }
      };
    }
  };

  const now = Date.now();
  const warningHelpers = helpers.filter(h => h.warningUntil && new Date(h.warningUntil).getTime() > now);
  const expiredWarningHelpers = helpers.filter(h => h.warningUntil && new Date(h.warningUntil).getTime() <= now);
  
  const promoReadyHelpers = helpers.filter(h => {
    const diffDays = (now - new Date(h.lastPromo).getTime()) / (1000 * 60 * 60 * 24);
    return diffDays >= 7;
  });

  return (
    <div className="min-h-screen bg-[#070709] text-neutral-100 relative overflow-x-hidden flex selection:bg-red-600 selection:text-white">
      <TopographyBackground />

      {successToast && (
        <div className="fixed top-6 right-6 z-50 bg-[#121216] border border-red-500/40 px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 backdrop-blur-md">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500"></div>
          <span className="text-sm font-medium text-neutral-200">{successToast}</span>
        </div>
      )}

      {/* SIDEBAR */}
      <aside className="w-72 bg-[#0b0b0e]/90 backdrop-blur-xl border-r border-neutral-800/60 flex flex-col z-20 shrink-0 select-none">
        <div className="p-6 border-b border-neutral-800/60 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-red-800 flex items-center justify-center shadow-lg shadow-red-600/20">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-extrabold text-lg tracking-wider text-white">DRUGHILL</h1>
            <p className="text-[11px] text-red-500 font-semibold tracking-widest uppercase">HELPER HUB</p>
          </div>
        </div>

        <div className="px-4 py-6 flex-1 space-y-1.5 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-neutral-500">Основное</div>
          
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all ${activeTab === 'dashboard' ? 'bg-white text-neutral-900 shadow-lg shadow-white/10 font-semibold' : 'text-neutral-400 hover:text-white hover:bg-neutral-900/60'}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
            Главная
          </button>

          <button 
            onClick={() => setActiveTab('helpers')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all ${activeTab === 'helpers' ? 'bg-white text-neutral-900 shadow-lg shadow-white/10 font-semibold' : 'text-neutral-400 hover:text-white hover:bg-neutral-900/60'}`}
          >
            <Users className="w-5 h-5" />
            Состав хелперов
          </button>

          <button 
            onClick={() => setActiveTab('warnings')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all ${activeTab === 'warnings' ? 'bg-white text-neutral-900 shadow-lg shadow-white/10 font-semibold' : 'text-neutral-400 hover:text-white hover:bg-neutral-900/60'}`}
          >
            <AlertTriangle className="w-5 h-5" />
            Выговоры и сроки
            {warningHelpers.length > 0 && (
              <span className="ml-auto bg-red-600 text-white text-xs px-2 py-0.5 rounded-full font-bold">{warningHelpers.length}</span>
            )}
          </button>

          <button 
            onClick={() => setActiveTab('promotions')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all ${activeTab === 'promotions' ? 'bg-white text-neutral-900 shadow-lg shadow-white/10 font-semibold' : 'text-neutral-400 hover:text-white hover:bg-neutral-900/60'}`}
          >
            <Clock className="w-5 h-5" />
            Таймер повышений
            {promoReadyHelpers.length > 0 && (
              <span className="ml-auto bg-emerald-600 text-white text-xs px-2 py-0.5 rounded-full font-bold">{promoReadyHelpers.length}</span>
            )}
          </button>
        </div>

        <div className="p-4 border-t border-neutral-800/60 bg-[#09090c]/55">
          <div className="bg-[#121216] border border-neutral-800/80 rounded-xl p-3">
            <div className="text-[11px] text-neutral-400 uppercase tracking-wider font-semibold mb-1">Ваша роль:</div>
            <select 
              value={currentUserRole}
              onChange={(e) => setCurrentUserRole(e.target.value)}
              className="w-full bg-[#18181c] text-white border border-neutral-700/60 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:border-red-500 cursor-pointer"
            >
              <option value="Следящий за происходящим">Следящий за происходящим</option>
              <option value="Главный следящий за хелперами">Главный следящий за хелперами</option>
              <option value="Следящий за хелперами">Следящий за хелперами</option>
            </select>
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 flex flex-col min-w-0 z-10">
        <header className="h-20 border-b border-neutral-800/60 bg-[#0b0b0e]/70 backdrop-blur-xl px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-xs uppercase font-bold tracking-widest text-neutral-400">DRUGHILL</span>
            <span className="text-neutral-600">/</span>
            <span className="text-sm font-semibold text-white capitalize">
              {activeTab === 'dashboard' && 'Главная'}
              {activeTab === 'helpers' && 'Состав хелперов'}
              {activeTab === 'warnings' && 'Выговоры и сроки'}
              {activeTab === 'promotions' && 'Повышения (7 дней)'}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 bg-[#131317] border border-neutral-800/80 px-4 py-2 rounded-xl">
              <div className="w-8 h-8 rounded-lg bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-500 font-bold text-xs">
                {currentUserRole === 'Следящий за происходящим' ? 'СЗП' : currentUserRole === 'Главный следящий за хелперами' ? 'ГСХ' : 'СХ'}
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-white">{currentUserRole}</div>
                <div className="text-[10px] text-emerald-400 flex items-center gap-1 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  Активно
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="p-8 flex-1 overflow-y-auto">
          {activeTab === 'dashboard' && (
            <div className="max-w-6xl mx-auto space-y-8">
              <div className="relative rounded-3xl bg-gradient-to-r from-[#141419] to-[#0f0f13] border border-neutral-800/80 p-10 overflow-hidden shadow-2xl">
                <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-red-600/10 to-transparent pointer-events-none"></div>
                <div className="relative z-10 max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/25 text-red-500 text-xs font-semibold mb-4">
                    <Shield className="w-3.5 h-3.5" /> Внутренний портал руководства
                  </div>
                  <h2 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight mb-3">
                    Всё о жизни в <span className="text-red-600">HELPER HUB</span>
                  </h2>
                  <p className="text-neutral-400 text-sm md:text-base leading-relaxed">
                    Централизованная система контроля хелперов, живые счётчики сроков выговоров, недельные таймеры повышений и детальные досье состава.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
                <div className="bg-[#111115] border border-neutral-800/80 rounded-2xl p-6 shadow-xl">
                  <div className="text-neutral-400 text-xs font-semibold uppercase tracking-wider mb-2">Всего хелперов</div>
                  <div className="text-3xl font-extrabold text-white">{helpers.length}</div>
                  <div className="mt-3 text-xs text-neutral-500">Активный состав</div>
                </div>

                <div className="bg-[#111115] border border-neutral-800/80 rounded-2xl p-6 shadow-xl">
                  <div className="text-neutral-400 text-xs font-semibold uppercase tracking-wider mb-2">Активные выговоры</div>
                  <div className="text-3xl font-extrabold text-red-500">{warningHelpers.length}</div>
                  <div className="mt-3 text-xs text-neutral-500">Требуют контроля</div>
                </div>

                <div className="bg-[#111115] border border-neutral-800/80 rounded-2xl p-6 shadow-xl">
                  <div className="text-neutral-400 text-xs font-semibold uppercase tracking-wider mb-2">Готовы к повышению</div>
                  <div className="text-3xl font-extrabold text-emerald-400">{promoReadyHelpers.length}</div>
                  <div className="mt-3 text-xs text-neutral-500">Прошло более 7 дней</div>
                </div>

                <div className="bg-[#111115] border border-neutral-800/80 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
                  <div>
                    <div className="text-neutral-400 text-xs font-semibold uppercase tracking-wider mb-2">Резервная копия</div>
                    <div className="text-xs text-neutral-400 mb-4">Экспорт/Импорт базы</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={exportData} className="flex-1 bg-[#1a1a20] hover:bg-neutral-800 text-white text-xs font-semibold py-2 px-3 rounded-xl border border-neutral-700/60 flex items-center justify-center gap-1.5">
                      <Download className="w-3.5 h-3.5" /> Экспорт
                    </button>
                    <label className="flex-1 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold py-2 px-3 rounded-xl cursor-pointer flex items-center justify-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" /> Импорт
                      <input type="file" accept=".json" onChange={importData} className="hidden" />
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'helpers' && (
            <div className="max-w-6xl mx-auto space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-extrabold text-white">Состав хелперов</h2>
                  <p className="text-neutral-400 text-sm">Управление хелперами, досье, заметки.</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                    <input 
                      type="text"
                      placeholder="Поиск..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="bg-[#111115] border border-neutral-800 text-white placeholder-neutral-500 text-sm rounded-xl pl-10 pr-4 py-2.5 focus:outline-none focus:border-red-500 w-64"
                    />
                  </div>
                  <button 
                    onClick={() => setShowAddModal(true)}
                    className="bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-lg shadow-red-600/20 flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" /> Добавить
                  </button>
                </div>
              </div>

              <div className="bg-[#111115] border border-neutral-800/80 rounded-2xl overflow-hidden shadow-2xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-neutral-800 bg-[#141419]/60 text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                        <th className="py-4 px-6">Никнейм</th>
                        <th className="py-4 px-6">Discord</th>
                        <th className="py-4 px-6">Должность</th>
                        <th className="py-4 px-6">Выговор</th>
                        <th className="py-4 px-6">Повышение</th>
                        <th className="py-4 px-6 text-right">Действия</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800/60 text-sm">
                      {helpers
                        .filter(h => h.name.toLowerCase().includes(searchQuery.toLowerCase()))
                        .map(h => {
                          const hasWarn = h.warningUntil && new Date(h.warningUntil).getTime() > now;
                          const promoDiff = (now - new Date(h.lastPromo).getTime()) / (1000 * 60 * 60 * 24);
                          const promoReady = promoDiff >= 7;

                          return (
                            <tr key={h.id} className="hover:bg-[#15151a]/60">
                              <td className="py-4 px-6 font-bold text-white flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-neutral-800 flex items-center justify-center text-neutral-300 font-bold text-xs">
                                  {h.name.charAt(0)}
                                </div>
                                {h.name}
                              </td>
                              <td className="py-4 px-6 text-neutral-400 font-mono text-xs">{h.discord}</td>
                              <td className="py-4 px-6">
                                <span className="px-2.5 py-1 rounded-lg bg-neutral-800 text-neutral-300 text-xs font-medium">
                                  {h.role}
                                </span>
                              </td>
                              <td className="py-4 px-6">
                                {hasWarn ? (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-500/10 text-red-500 text-xs font-semibold border border-red-500/20">
                                    До {new Date(h.warningUntil).toLocaleDateString('ru-RU')}
                                  </span>
                                ) : (
                                  <span className="text-neutral-500 text-xs">Нет</span>
                                )}
                              </td>
                              <td className="py-4 px-6">
                                {promoReady ? (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 text-xs font-semibold border border-emerald-500/20">
                                    Пора повышать!
                                  </span>
                                ) : (
                                  <span className="text-neutral-400 text-xs">Через {Math.max(0, 7 - Math.floor(promoDiff))} дн.</span>
                                )}
                              </td>
                              <td className="py-4 px-6 text-right space-x-2">
                                <button 
                                  onClick={() => setSelectedHelper(h)}
                                  className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold"
                                >
                                  Досье
                                </button>
                                <button 
                                  onClick={() => deleteHelper(h.id)}
                                  className="p-1.5 rounded-lg bg-neutral-800 hover:bg-red-600/20 text-neutral-400 hover:text-red-500"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'warnings' && (
            <div className="max-w-6xl mx-auto space-y-6">
              <div>
                <h2 className="text-2xl font-extrabold text-white">Сроки выговоров</h2>
                <p className="text-neutral-400 text-sm">Мониторинг дисциплинарных взысканий.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {helpers.map(h => {
                  const hasWarn = h.warningUntil && new Date(h.warningUntil).getTime() > now;
                  const isExpired = h.warningUntil && new Date(h.warningUntil).getTime() <= now;

                  return (
                    <div key={h.id} className={`bg-[#111115] border rounded-2xl p-6 shadow-xl flex flex-col justify-between ${isExpired ? 'border-red-600' : hasWarn ? 'border-amber-500/50' : 'border-neutral-800'}`}>
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-lg font-bold text-white">{h.name}</h3>
                          <span className="text-xs font-mono text-neutral-400">{h.role}</span>
                        </div>

                        {hasWarn ? (
                          <div className="bg-amber-500/10 border border-amber-500/25 rounded-xl p-4 mb-4">
                            <div className="text-xs text-amber-500 font-semibold mb-1">Выговор активен</div>
                            <div className="text-sm text-neutral-200 font-mono">До: {new Date(h.warningUntil).toLocaleString('ru-RU')}</div>
                          </div>
                        ) : isExpired ? (
                          <div className="bg-red-500/15 border border-red-500/40 rounded-xl p-4 mb-4">
                            <div className="text-xs text-red-500 font-bold uppercase tracking-wider mb-1">Срок истёк — Снять выговор!</div>
                          </div>
                        ) : (
                          <div className="bg-[#15151a] border border-neutral-800/60 rounded-xl p-4 mb-4">
                            <div className="text-xs text-neutral-400">Нет выговоров</div>
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2">
                        {(hasWarn || isExpired) ? (
                          <button 
                            onClick={() => removeWarning(h.id)}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2.5 rounded-xl"
                          >
                            Снять выговор
                          </button>
                        ) : (
                          <button 
                            onClick={() => {
                              setTargetHelperId(h.id);
                              setShowWarningModal(true);
                            }}
                            className="w-full bg-red-600/20 hover:bg-red-600 text-red-500 hover:text-white text-xs font-semibold py-2.5 rounded-xl border border-red-500/30"
                          >
                            Выдать выговор
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'promotions' && (
            <div className="max-w-6xl mx-auto space-y-6">
              <div>
                <h2 className="text-2xl font-extrabold text-white">Недельный таймер повышений (7 дней)</h2>
                <p className="text-neutral-400 text-sm">Отслеживание времени до повышения.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {helpers.map(h => {
                  const promoDiff = (now - new Date(h.lastPromo).getTime()) / (1000 * 60 * 60 * 24);
                  const promoReady = promoDiff >= 7;
                  const progressPct = Math.min(100, Math.max(0, (promoDiff / 7) * 100));

                  return (
                    <div key={h.id} className={`bg-[#111115] border rounded-2xl p-6 shadow-xl flex flex-col justify-between ${promoReady ? 'border-emerald-500/60' : 'border-neutral-800'}`}>
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="text-lg font-bold text-white">{h.name}</h3>
                          <span className="text-xs font-mono text-neutral-400">{h.role}</span>
                        </div>

                        <div className="mb-4">
                          <div className="flex justify-between text-xs mb-1.5">
                            <span className="text-neutral-400">Прошло:</span>
                            <span className={promoReady ? "text-emerald-400 font-bold" : "text-neutral-300 font-mono"}>
                              {Math.floor(promoDiff)} / 7 дней
                            </span>
                          </div>
                          <div className="w-full bg-neutral-800 h-2 rounded-full overflow-hidden">
                            <div 
                              className={`h-full ${promoReady ? 'bg-emerald-500' : 'bg-red-600'}`} 
                              style={{ width: `${progressPct}%` }}
                            ></div>
                          </div>
                        </div>

                        {promoReady && (
                          <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-3 mb-4 text-xs text-emerald-400 font-semibold flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 shrink-0" /> Пора повышать хелпера!
                          </div>
                        )}
                      </div>

                      <button 
                        onClick={() => promoteHelper(h.id)}
                        className="w-full bg-[#1a1a20] hover:bg-neutral-800 text-white text-xs font-semibold py-2.5 rounded-xl border border-neutral-700/60 flex items-center justify-center gap-2"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Сбросить таймер
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      </main>

      {/* MODALS */}
      {selectedHelper && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#111115] border border-neutral-800 rounded-3xl max-w-lg w-full p-8 shadow-2xl relative">
            <button 
              onClick={() => setSelectedHelper(null)}
              className="absolute top-6 right-6 text-neutral-400 hover:text-white p-2 rounded-xl bg-neutral-900"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 rounded-2xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-500 font-extrabold text-xl">
                {selectedHelper.name.charAt(0)}
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-white">{selectedHelper.name}</h3>
                <div className="text-xs font-mono text-neutral-400">{selectedHelper.discord} • {selectedHelper.role}</div>
              </div>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="text-xs font-bold text-neutral-400 uppercase tracking-wider block mb-2">Заметки о хелпере</label>
                <div className="bg-[#16161b] border border-neutral-800 rounded-2xl p-4 text-xs font-mono text-neutral-300 whitespace-pre-line max-h-40 overflow-y-auto">
                  {selectedHelper.notes || 'Заметок нет.'}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-400 uppercase tracking-wider block mb-2">Добавить заметку</label>
                <div className="flex gap-2">
                  <input 
                    type="text"
                    placeholder="Введите заметку..."
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    className="flex-1 bg-[#16161b] border border-neutral-800 text-white placeholder-neutral-500 text-xs rounded-xl px-4 py-2.5 focus:outline-none focus:border-red-500"
                  />
                  <button 
                    onClick={() => addNote(selectedHelper.id)}
                    className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl"
                  >
                    Добавить
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-neutral-800">
              <button 
                onClick={() => setSelectedHelper(null)}
                className="bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold px-5 py-2.5 rounded-xl"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#111115] border border-neutral-800 rounded-3xl max-w-md w-full p-8 shadow-2xl relative">
            <button 
              onClick={() => setShowAddModal(false)}
              className="absolute top-6 right-6 text-neutral-400 hover:text-white p-2 rounded-xl bg-neutral-900"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-extrabold text-white mb-6">Добавить хелпера</h3>

            <form onSubmit={addHelper} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-neutral-400 uppercase tracking-wider block mb-2">Никнейм *</label>
                <input 
                  type="text"
                  required
                  placeholder="Nikita_Belov"
                  value={newHelperName}
                  onChange={(e) => setNewHelperName(e.target.value)}
                  className="w-full bg-[#16161b] border border-neutral-800 text-white text-sm rounded-xl px-4 py-3 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-400 uppercase tracking-wider block mb-2">Discord</label>
                <input 
                  type="text"
                  placeholder="username#0000"
                  value={newHelperDiscord}
                  onChange={(e) => setNewHelperDiscord(e.target.value)}
                  className="w-full bg-[#16161b] border border-neutral-800 text-white text-sm rounded-xl px-4 py-3 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-400 uppercase tracking-wider block mb-2">Должность</label>
                <select 
                  value={newHelperRole}
                  onChange={(e) => setNewHelperRole(e.target.value)}
                  className="w-full bg-[#16161b] border border-neutral-800 text-white text-sm rounded-xl px-4 py-3 focus:outline-none focus:border-red-500 cursor-pointer"
                >
                  <option value="Хелпер">Хелпер</option>
                  <option value="Старший хелпер">Старший хелпер</option>
                  <option value="Следящий за хелперами">Следящий за хелперами</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-neutral-800">
                <button 
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold px-5 py-3 rounded-xl"
                >
                  Отмена
                </button>
                <button 
                  type="submit"
                  className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-6 py-3 rounded-xl"
                >
                  Добавить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showWarningModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#111115] border border-neutral-800 rounded-3xl max-w-sm w-full p-8 shadow-2xl relative">
            <button 
              onClick={() => setShowWarningModal(false)}
              className="absolute top-6 right-6 text-neutral-400 hover:text-white p-2 rounded-xl bg-neutral-900"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-extrabold text-white mb-4">Выдать выговор</h3>

            <form onSubmit={issueWarning} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-neutral-400 uppercase tracking-wider block mb-2">Срок (дней)</label>
                <select 
                  value={warningDays}
                  onChange={(e) => setWarningDays(e.target.value)}
                  className="w-full bg-[#16161b] border border-neutral-800 text-white text-sm rounded-xl px-4 py-3 focus:outline-none focus:border-red-500 cursor-pointer"
                >
                  <option value="3">3 дня</option>
                  <option value="5">5 дней</option>
                  <option value="7">7 дней</option>
                  <option value="14">14 дней</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-neutral-800">
                <button 
                  type="button"
                  onClick={() => setShowWarningModal(false)}
                  className="bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl"
                >
                  Отмена
                </button>
                <button 
                  type="submit"
                  className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-5 py-2.5 rounded-xl"
                >
                  Выдать
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
