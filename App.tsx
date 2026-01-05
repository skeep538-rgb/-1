
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Dumbbell, 
  BarChart2, 
  Settings, 
  Trash2, 
  Play, 
  CheckCircle2, 
  Timer as TimerIcon, 
  ArrowLeft,
  Search,
  X,
  ChevronRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  PlusCircle,
  ClipboardList,
  Activity
} from 'lucide-react';
import { Routine, Exercise, SetInfo, RoutineExercise, WorkoutHistory, ExerciseCategory, LogEntry } from './types';
import { EXERCISE_LIST, INITIAL_ROUTINE } from './constants';
import Timer from './components/Timer';
import { getAIWorkoutAdvice } from './services/geminiService';

// --- Mock Data Generator for 2 Years ---
const generateMockData = () => {
  const today = new Date();
  const history: WorkoutHistory[] = [];
  
  for (let i = 0; i < 730; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    
    if (i % 3 === 0) {
      const growthFactor = (730 - i) / 730; 
      const baseWeight = 40 + (growthFactor * 40);
      
      const entries: LogEntry[] = [
        { 
          id: `e-${i}`, 
          exerciseId: i % 2 === 0 ? 'c1' : 'lf1', 
          sets: Array(4).fill(null).map((_, sIdx) => ({
            id: `s-${i}-${sIdx}`,
            weight: Math.round(baseWeight + (sIdx * 5)),
            reps: 10,
            isWarmup: false,
            isCompleted: true
          }))
        }
      ];

      const vol = entries.reduce((s, e) => s + e.sets.reduce((ss, st) => ss + (st.weight * st.reps), 0), 0);
      
      history.push({
        id: `mock-${i}`,
        routineName: i % 2 === 0 ? "상체" : "하체",
        date: dateStr,
        totalVolume: vol,
        duration: 45,
        entries
      });
    }
  }

  const routines: Routine[] = [
    {
      id: 'r-push',
      name: '밀기 루틴',
      exercises: [
        { id: 're1', exerciseId: 'c1', sets: [{ id: 's1', weight: 60, reps: 10, isWarmup: false, isCompleted: false }], restTime: 90 },
        { id: 're2', exerciseId: 's3', sets: [{ id: 's1', weight: 20, reps: 12, isWarmup: false, isCompleted: false }], restTime: 60 }
      ]
    }
  ];

  return { history, routines };
};

// --- Custom Line Chart Component ---
const LineChart: React.FC<{ 
  data: { label: string, value: number, fullDate?: string }[], 
  selectedIndex: number | null, 
  onSelect: (index: number) => void,
  isScrollable?: boolean
}> = ({ data, selectedIndex, onSelect, isScrollable = true }) => {
  const width = isScrollable ? 1000 : 500; // 반응형일 때는 기준 폭을 좁게 잡음
  const height = 200;
  const padding = 40;

  const maxValue = Math.max(...data.map(d => d.value), 100);
  const minValue = Math.min(...data.map(d => d.value), 0);
  const range = (maxValue - minValue) || 1;

  const points = data.map((d, i) => {
    const x = (i / (data.length - 1 || 1)) * (width - padding * 2) + padding;
    const y = height - ((d.value - minValue) / range) * (height - padding * 2) - padding;
    return { x, y };
  });

  const pathD = points.length > 0 
    ? `M ${points[0].x} ${points[0].y} ` + points.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ')
    : '';

  return (
    <div className={`w-full ${isScrollable ? 'overflow-x-auto' : ''} py-4`}>
      <svg 
        viewBox={`0 0 ${width} ${height}`} 
        className={`${isScrollable ? 'min-w-[600px]' : 'w-full'} h-auto cursor-pointer`} 
        preserveAspectRatio={isScrollable ? "none" : "xMidYMid meet"}
      >
        {/* Horizontal Lines */}
        {[0, 0.5, 1].map((p, i) => (
          <line 
            key={i}
            x1={padding} 
            y1={height - padding - p * (height - padding * 2)} 
            x2={width - padding} 
            y2={height - padding - p * (height - padding * 2)} 
            stroke="#F1F5F9" 
            strokeWidth="1"
          />
        ))}

        {/* The Line */}
        <path 
          d={pathD} 
          fill="none" 
          stroke="#2563EB" 
          strokeWidth="4" 
          strokeLinecap="round" 
          strokeLinejoin="round"
          className="transition-all duration-500"
        />

        {/* Interaction Areas */}
        {points.map((p, i) => {
          const barWidth = (width - padding * 2) / (data.length - 1 || 1);
          return (
            <rect
              key={`hit-${i}`}
              x={p.x - barWidth / 2}
              y={0}
              width={barWidth}
              height={height}
              fill="transparent"
              onClick={() => onSelect(i)}
            />
          );
        })}

        {/* Data Points */}
        {points.map((p, i) => (
          <g key={i} onClick={() => onSelect(i)}>
            <circle 
              cx={p.x} 
              cy={p.y} 
              r={selectedIndex === i ? "8" : "5"} 
              fill={selectedIndex === i ? "#2563EB" : "#94A3B8"} 
              stroke="white" 
              strokeWidth="2" 
              className="transition-all"
            />
            {/* Label display logic */}
            {(isScrollable ? (i % (data.length > 15 ? 3 : 1) === 0 || i === data.length - 1) : true) && (
              <text 
                x={p.x} 
                y={height - 10} 
                textAnchor="middle" 
                className={`text-[12px] font-bold ${selectedIndex === i ? 'fill-blue-600' : 'fill-slate-400'}`}
              >
                {data[i].label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
};

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('routines');
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [history, setHistory] = useState<WorkoutHistory[]>([]);
  const [allExercises, setAllExercises] = useState<Exercise[]>([]);
  const [activeWorkout, setActiveWorkout] = useState<Routine | null>(null);
  const [showRestTimer, setShowRestTimer] = useState(false);
  const [restDuration, setRestDuration] = useState(0);
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);
  
  const [showExerciseSelector, setShowExerciseSelector] = useState<{ target: 'routine' | 'manual' } | null>(null);
  const [showRoutineSelector, setShowRoutineSelector] = useState(false);
  const [viewDate, setViewDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [showManualLogModal, setShowManualLogModal] = useState(false);
  const [manualWorkout, setManualWorkout] = useState<Routine>({ id: 'manual', name: '수동 기록', exercises: [] });
  const [searchQuery, setSearchQuery] = useState('');
  
  const [statsPeriod, setStatsPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [statsRange, setStatsRange] = useState<'1y' | '2y'>('1y');
  const [selectedStatIndex, setSelectedStatIndex] = useState<number | null>(6); 
  const [aiAdvice, setAiAdvice] = useState<string>('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  const handleLoadRoutineToManual = (r: Routine) => {
    setManualWorkout({
      ...manualWorkout,
      exercises: r.exercises.map(re => ({
        ...re,
        id: 're-' + Math.random(),
        sets: re.sets.map(s => ({ ...s, id: 's-' + Math.random(), isCompleted: true }))
      }))
    });
    setShowRoutineSelector(false);
  };

  const handleAddExerciseToTarget = (exerciseId: string) => {
    if (!showExerciseSelector) return;
    const newRe: RoutineExercise = {
      id: 're-' + Math.random(),
      exerciseId,
      restTime: 60,
      sets: [{ id: 's-' + Math.random(), weight: 0, reps: 0, isWarmup: false, isCompleted: showExerciseSelector.target === 'manual' }]
    };

    if (showExerciseSelector.target === 'routine' && editingRoutine) {
      setEditingRoutine({
        ...editingRoutine,
        exercises: [...editingRoutine.exercises, newRe]
      });
    } else if (showExerciseSelector.target === 'manual') {
      setManualWorkout({
        ...manualWorkout,
        exercises: [...manualWorkout.exercises, newRe]
      });
    }
    setShowExerciseSelector(null);
  };

  const fetchAIAdvice = async (routine: Routine) => {
    setIsAiLoading(true);
    const routineDescription = routine.exercises
      .map(re => {
        const ex = allExercises.find(e => e.id === re.exerciseId);
        return `${ex?.name} (${re.sets.length}세트)`;
      })
      .join(', ');
    const advice = await getAIWorkoutAdvice(routineDescription);
    setAiAdvice(advice || '');
    setIsAiLoading(false);
  };

  useEffect(() => {
    const savedHistory = localStorage.getItem('fit_history');
    if (!savedHistory || JSON.parse(savedHistory).length === 0) {
      const mock = generateMockData();
      setRoutines(mock.routines);
      setHistory(mock.history);
      setAllExercises(EXERCISE_LIST);
    } else {
      setRoutines(JSON.parse(localStorage.getItem('fit_routines') || '[]'));
      setHistory(JSON.parse(savedHistory));
      setAllExercises(JSON.parse(localStorage.getItem('fit_exercises') || '[]'));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('fit_routines', JSON.stringify(routines));
    localStorage.setItem('fit_history', JSON.stringify(history));
    localStorage.setItem('fit_exercises', JSON.stringify(allExercises));
  }, [routines, history, allExercises]);

  const daysInMonth = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();
    const days: (string | null)[] = Array(firstDay).fill(null);
    for (let d = 1; d <= lastDate; d++) {
      days.push(`${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    return days;
  }, [viewDate]);

  const formattedStats = useMemo(() => {
    const now = new Date();
    if (statsPeriod === 'daily') {
      return Array.from({ length: 7 }).map((_, i) => {
        const d = new Date(now);
        d.setDate(d.getDate() - (6 - i));
        const ds = d.toISOString().split('T')[0];
        const dayName = d.toLocaleDateString('ko-KR', { weekday: 'short' });
        return { 
          label: dayName, 
          value: history.filter(h => h.date === ds).reduce((s, h) => s + h.totalVolume, 0),
          fullDate: ds,
          dayName: dayName
        };
      });
    } else if (statsPeriod === 'weekly') {
      return Array.from({ length: 12 }).map((_, i) => {
        const end = new Date(now);
        end.setDate(now.getDate() - (11 - i) * 7);
        const start = new Date(end);
        start.setDate(end.getDate() - 6);
        
        const monthStart = new Date(end.getFullYear(), end.getMonth(), 1);
        const weekNum = Math.ceil((end.getDate() + monthStart.getDay()) / 7);
        const weekLabel = `${end.getFullYear()}년 ${end.getMonth() + 1}월 ${weekNum}주`;

        const vol = history.filter(h => {
          const hd = new Date(h.date);
          return hd >= start && hd <= end;
        }).reduce((s, h) => s + h.totalVolume, 0);

        return { 
          label: `${11-i === 0 ? '이번' : 11-i + '주'}`, 
          value: vol,
          weekLabel,
          startDate: start.toISOString().split('T')[0],
          endDate: end.toISOString().split('T')[0]
        };
      });
    } else {
      const monthCount = statsRange === '1y' ? 12 : 24;
      return Array.from({ length: monthCount }).map((_, i) => {
        const d = new Date(now.getFullYear(), now.getMonth() - (monthCount - 1 - i), 1);
        const vol = history.filter(h => {
          const hd = new Date(h.date);
          return hd.getMonth() === d.getMonth() && hd.getFullYear() === d.getFullYear();
        }).reduce((s, h) => s + h.totalVolume, 0);
        return { 
          label: `${d.getMonth() + 1}월`, 
          value: vol,
          fullLabel: `${d.getFullYear()}년 ${d.getMonth() + 1}월`,
          year: d.getFullYear(),
          month: d.getMonth() + 1
        };
      });
    }
  }, [history, statsPeriod, statsRange]);

  const selectedStatDetail = useMemo(() => {
    if (selectedStatIndex === null) return null;
    const statItem: any = formattedStats[selectedStatIndex];
    if (!statItem) return null;

    let filteredHistory: WorkoutHistory[] = [];
    let displayTitle = '';

    if (statsPeriod === 'daily') {
      filteredHistory = history.filter(h => h.date === statItem.fullDate);
      displayTitle = `${statItem.fullDate} (${statItem.dayName}요일)`;
    } else if (statsPeriod === 'weekly') {
      const start = new Date(statItem.startDate);
      const end = new Date(statItem.endDate);
      filteredHistory = history.filter(h => {
        const hd = new Date(h.date);
        return hd >= start && hd <= end;
      });
      displayTitle = statItem.weekLabel;
    } else {
      filteredHistory = history.filter(h => {
        const hd = new Date(h.date);
        return hd.getFullYear() === statItem.year && hd.getMonth() + 1 === statItem.month;
      });
      displayTitle = statItem.fullLabel;
    }

    const totalSets = filteredHistory.reduce((s, h) => s + h.entries.reduce((ss, e) => ss + e.sets.length, 0), 0);
    const totalReps = filteredHistory.reduce((s, h) => s + h.entries.reduce((ss, e) => ss + e.sets.reduce((sss, set) => sss + set.reps, 0), 0), 0);
    
    return {
      title: displayTitle,
      volume: statItem.value,
      sets: totalSets,
      reps: totalReps,
      hasRecord: filteredHistory.length > 0
    };
  }, [formattedStats, selectedStatIndex, statsPeriod, history]);

  const Header: React.FC<{ title: string; showBack?: boolean; onBack?: () => void }> = ({ title, showBack, onBack }) => (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-xl border-b px-4 h-16 flex items-center justify-between shadow-sm">
      <div className="flex items-center space-x-3">
        {showBack && <button onClick={onBack} className="p-2 -ml-2 hover:bg-gray-100 rounded-full transition-all active:scale-90"><ArrowLeft size={24} /></button>}
        <h1 className="text-xl font-bold text-gray-900 tracking-tight">{title}</h1>
      </div>
      <div className="w-9 h-9 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg"><Dumbbell size={18} className="text-white" /></div>
    </header>
  );

  const BottomNav: React.FC<{ activeTab: string; onTabChange: (tab: string) => void }> = ({ activeTab, onTabChange }) => (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t flex justify-around items-center h-20 px-2 pb-2 shadow-[0_-8px_24px_rgba(0,0,0,0.05)] z-40">
      {[
        { id: 'routines', label: '루틴', icon: Dumbbell },
        { id: 'history', label: '기록', icon: CalendarIcon },
        { id: 'stats', label: '통계', icon: BarChart2 },
      ].map(({ id, label, icon: Icon }) => (
        <button key={id} onClick={() => onTabChange(id)} className={`flex flex-col items-center justify-center flex-1 py-1 transition-all duration-300 ${activeTab === id ? 'text-blue-600 scale-110' : 'text-gray-400 opacity-60'}`}>
          <Icon size={24} />
          <span className="text-[10px] font-bold mt-1">{label}</span>
        </button>
      ))}
    </nav>
  );

  const ExerciseCard = ({ re, target, onRemoveEx }: any) => {
    const ex = allExercises.find(e => e.id === re.exerciseId);
    return (
      <div className="bg-white border border-slate-100 rounded-[32px] shadow-sm p-6 space-y-4 animate-slideUp">
        <div className="flex items-center justify-between">
          <div className="flex flex-col"><span className="font-black text-slate-800 text-base">{ex?.name || '알 수 없는 운동'}</span><span className="text-[9px] font-black text-blue-500 uppercase">{ex?.category}</span></div>
          <button onClick={onRemoveEx} className="text-red-300 p-2"><Trash2 size={18}/></button>
        </div>
        <div className="space-y-2">
           {re.sets.map((set: any, idx: number) => (
              <div key={set.id} className="flex items-center space-x-2">
                 <div className="w-6 text-[10px] font-black text-slate-300">{idx + 1}</div>
                 <div className="flex-1 relative">
                   <input type="number" value={set.weight || ''} onChange={(e) => {
                     const obj = target === 'routine' ? editingRoutine : manualWorkout;
                     if (obj) {
                       const newObj = { ...obj };
                       const exercise = newObj.exercises.find(e => e.id === re.id);
                       const targetSet = exercise?.sets.find(s => s.id === set.id);
                       if (targetSet) targetSet.weight = parseFloat(e.target.value) || 0;
                       target === 'routine' ? setEditingRoutine(newObj) : setManualWorkout(newObj);
                     }
                   }} className="w-full bg-slate-50 border-none rounded-xl py-2.5 text-center font-bold text-sm" placeholder="0" />
                   <span className="absolute right-2 top-2.5 text-[8px] font-black text-slate-300">KG</span>
                 </div>
                 <div className="flex-1 relative">
                   <input type="number" value={set.reps || ''} onChange={(e) => {
                     const obj = target === 'routine' ? editingRoutine : manualWorkout;
                     if (obj) {
                       const newObj = { ...obj };
                       const exercise = newObj.exercises.find(e => e.id === re.id);
                       const targetSet = exercise?.sets.find(s => s.id === set.id);
                       if (targetSet) targetSet.reps = parseInt(e.target.value) || 0;
                       target === 'routine' ? setEditingRoutine(newObj) : setManualWorkout(newObj);
                     }
                   }} className="w-full bg-slate-50 border-none rounded-xl py-2.5 text-center font-bold text-sm" placeholder="0" />
                   <span className="absolute right-2 top-2.5 text-[8px] font-black text-slate-300">회</span>
                 </div>
                 <button onClick={() => {
                   const obj = target === 'routine' ? editingRoutine : manualWorkout;
                   if (obj) {
                     const newObj = { ...obj };
                     const exercise = newObj.exercises.find(e => e.id === re.id);
                     const targetSet = exercise?.sets.find(s => s.id === set.id);
                     if (targetSet) targetSet.isWarmup = !targetSet.isWarmup;
                     target === 'routine' ? setEditingRoutine(newObj) : setManualWorkout(newObj);
                   }
                 }} className={`px-3 py-2.5 rounded-xl text-[10px] font-black border ${set.isWarmup ? 'bg-orange-50 border-orange-100 text-orange-500' : 'bg-slate-50 border-transparent text-slate-300'}`}>W</button>
              </div>
           ))}
           <button onClick={() => {
              const obj = target === 'routine' ? editingRoutine : manualWorkout;
              if (obj) {
                const newObj = { ...obj };
                const ex = newObj.exercises.find(e => e.id === re.id);
                if (ex) {
                  const lastSet = ex.sets[ex.sets.length - 1];
                  ex.sets.push({ id: 's' + Math.random(), weight: lastSet?.weight || 0, reps: lastSet?.reps || 0, isWarmup: false, isCompleted: target === 'manual' });
                  target === 'routine' ? setEditingRoutine(newObj) : setManualWorkout(newObj);
                }
              }
           }} className="w-full py-2.5 bg-slate-50 text-slate-400 rounded-2xl text-[10px] font-black border-2 border-dashed border-slate-100">+ 세트 추가</button>
        </div>
      </div>
    );
  };

  if (activeWorkout) {
    return (
      <div className="min-h-screen bg-slate-50 pb-32">
        <Header title={activeWorkout.name} showBack onBack={() => setActiveWorkout(null)} />
        <div className="p-4 space-y-4 max-w-lg mx-auto">
          {activeWorkout.exercises.map((re) => {
            const exercise = allExercises.find(e => e.id === re.exerciseId);
            return (
              <div key={re.id} className="bg-white rounded-[32px] shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 flex items-center space-x-4 bg-slate-50/50">
                  <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-black text-lg">{exercise?.name[0]}</div>
                  <div><h3 className="font-bold text-slate-900">{exercise?.name}</h3><span className="text-[10px] text-blue-500 font-black uppercase">{exercise?.category}</span></div>
                </div>
                <div className="p-4 space-y-2">
                  {re.sets.map((set, idx) => (
                    <div key={set.id} className={`flex items-center space-x-3 p-3 rounded-2xl ${set.isCompleted ? 'bg-green-50' : 'bg-slate-50'}`}>
                      <div className="w-8 text-[10px] font-black text-slate-400 text-center">{set.isWarmup ? 'W' : idx + 1}</div>
                      <div className="flex-1 text-center font-bold text-slate-800">{set.weight}kg</div>
                      <div className="flex-1 text-center font-bold text-slate-800">{set.reps}회</div>
                      <button onClick={() => {
                        if (!set.isCompleted) { setRestDuration(re.restTime); setShowRestTimer(true); }
                        setActiveWorkout({ ...activeWorkout, exercises: activeWorkout.exercises.map(ex => ex.id === re.id ? { ...ex, sets: ex.sets.map(item => item.id === set.id ? { ...item, isCompleted: !item.isCompleted } : item) } : ex) });
                      }} className={`w-12 h-10 rounded-xl flex items-center justify-center ${set.isCompleted ? 'bg-green-500 text-white' : 'bg-white border-2 border-slate-200 text-slate-200'}`}><CheckCircle2 size={20} /></button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div className="fixed bottom-0 left-0 right-0 p-6 bg-white border-t z-50 rounded-t-[40px] shadow-2xl">
          <button onClick={() => {
            const entries = activeWorkout.exercises.map(ex => ({ id: ex.id, exerciseId: ex.exerciseId, sets: ex.sets.filter(s => s.isCompleted) })).filter(e => e.sets.length > 0);
            const totalVol = entries.reduce((s, e) => s + e.sets.reduce((ss, st) => ss + (st.weight * st.reps), 0), 0);
            setHistory([{ id: Date.now().toString(), routineName: activeWorkout.name, date: new Date().toISOString().split('T')[0], totalVolume: totalVol, duration: 45, entries }, ...history]);
            setActiveWorkout(null); setActiveTab('history');
          }} className="w-full bg-slate-900 text-white py-4.5 rounded-[24px] font-black shadow-xl">기록 저장</button>
        </div>
        {showRestTimer && <Timer initialSeconds={restDuration} onClose={() => setShowRestTimer(false)} />}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      <Header title="FitMaster KR" />
      <main className="p-4 max-w-lg mx-auto">
        {activeTab === 'routines' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-black text-slate-900">루틴 관리</h2>
              <button onClick={() => setEditingRoutine({ id: Date.now().toString(), name: '새 루틴', exercises: [] })} className="bg-blue-600 text-white w-12 h-12 rounded-2xl flex items-center justify-center"><Plus size={24} /></button>
            </div>
            <div className="grid gap-4">
              {routines.map(r => (
                <div key={r.id} className="bg-white p-6 rounded-[32px] shadow-sm border border-slate-100">
                  <div className="flex justify-between items-start mb-6">
                    <div><h3 className="text-lg font-black text-slate-900">{r.name}</h3><span className="text-[10px] font-black text-blue-500">{r.exercises.length}종목</span></div>
                    <div className="flex space-x-1"><button onClick={() => setEditingRoutine(r)} className="p-2 text-slate-300"><Settings size={18} /></button><button onClick={() => setRoutines(routines.filter(item => item.id !== r.id))} className="p-2 text-slate-300"><Trash2 size={18} /></button></div>
                  </div>
                  <div className="flex flex-col space-y-2">
                    <button onClick={() => setActiveWorkout({ ...r, exercises: r.exercises.map(re => ({ ...re, sets: re.sets.map(s => ({ ...s, isCompleted: false })) })) })} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black flex items-center justify-center space-x-2"><Play size={16} fill="currentColor" /><span>시작하기</span></button>
                    <button onClick={() => fetchAIAdvice(r)} className="w-full bg-blue-50 text-blue-600 py-3 rounded-2xl font-bold text-xs flex items-center justify-center space-x-2">
                      <Activity size={14} />
                      <span>{isAiLoading ? 'AI 코치 분석 중...' : 'AI 코치 피드백 받기'}</span>
                    </button>
                  </div>
                  {aiAdvice && (
                    <div className="mt-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-[11px] font-bold text-slate-600 leading-relaxed animate-fadeIn">
                      <div className="text-blue-600 font-black mb-1 uppercase tracking-tighter">AI Coach Advice</div>
                      {aiAdvice}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-black text-slate-900">운동 기록</h2>
            <div className="bg-white p-6 rounded-[32px] shadow-sm border border-slate-100">
               <div className="flex justify-between items-center mb-6">
                 <span className="font-black text-slate-900">{viewDate.getFullYear()}년 {viewDate.getMonth() + 1}월</span>
                 <div className="flex space-x-2">
                   <button onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))} className="p-2 bg-slate-50 rounded-xl"><ChevronLeft size={18}/></button>
                   <button onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))} className="p-2 bg-slate-50 rounded-xl"><ChevronRight size={18}/></button>
                 </div>
               </div>
               <div className="grid grid-cols-7 gap-1">
                 {['일','월','화','수','목','금','토'].map(d => <div key={d} className="text-center text-[10px] font-black text-slate-300 mb-2">{d}</div>)}
                 {daysInMonth.map((day, idx) => {
                   const vol = day ? history.filter(h => h.date === day).reduce((s, h) => s + h.totalVolume, 0) : 0;
                   return (
                     <button key={idx} onClick={() => day && setSelectedDate(day)} className={`h-14 rounded-2xl flex flex-col items-center justify-center border-2 ${day === selectedDate ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : vol > 0 ? 'bg-white border-blue-100 text-blue-600' : 'bg-white border-transparent text-slate-500'}`}>
                       <span className="text-xs font-black">{day ? day.split('-')[2] : ''}</span>
                       {vol > 0 && <span className="text-[7px] font-black">{vol >= 1000 ? (vol/1000).toFixed(1) + 't' : vol + 'kg'}</span>}
                     </button>
                   );
                 })}
               </div>
            </div>
            {history.some(h => h.date === selectedDate) ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white p-5 rounded-[24px] border border-slate-100"><span className="text-[10px] font-black text-slate-400">일일 총 볼륨</span><div className="text-xl font-black text-blue-600">{history.filter(h => h.date === selectedDate).reduce((s,h)=>s+h.totalVolume, 0).toLocaleString()}kg</div></div>
                  <div className="bg-white p-5 rounded-[24px] border border-slate-100"><span className="text-[10px] font-black text-slate-400">총 세트수</span><div className="text-xl font-black text-slate-900">{history.filter(h => h.date === selectedDate).reduce((s,h)=>s+h.entries.reduce((ss,e)=>ss+e.sets.length,0), 0)}</div></div>
                </div>
                {history.filter(h => h.date === selectedDate).map(h => (
                  <div key={h.id} className="bg-white p-6 rounded-[32px] shadow-sm border border-slate-100">
                    <div className="flex justify-between items-center mb-4"><h4 className="font-black text-slate-900">{h.routineName}</h4><button onClick={() => setHistory(history.filter(item => item.id !== h.id))} className="text-slate-200"><Trash2 size={16}/></button></div>
                    <div className="space-y-2">{h.entries.map((e, i) => <div key={i} className="flex justify-between text-xs font-bold text-slate-600"><span>{allExercises.find(ex => ex.id === e.exerciseId)?.name}</span><span>{e.sets.length}세트</span></div>)}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white p-10 rounded-[32px] border-2 border-dashed border-slate-200 text-center"><p className="text-slate-400 font-bold text-sm mb-4">기록이 없습니다.</p><button onClick={() => { setManualWorkout({id: 'manual', name: '수동 기록', exercises: []}); setShowManualLogModal(true); }} className="bg-slate-900 text-white px-6 py-3 rounded-2xl font-black text-xs">기록 추가</button></div>
            )}
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-black text-slate-900">성장 통계</h2>
            
            {/* 기간 탭 */}
            <div className="flex bg-slate-100 p-1 rounded-2xl">
              {(['daily', 'weekly', 'monthly'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    setStatsPeriod(p);
                    // Reset selection when changing period
                    if (p === 'daily') setSelectedStatIndex(6);
                    else setSelectedStatIndex(formattedStats.length - 1);
                  }}
                  className={`flex-1 py-3 rounded-xl text-xs font-black transition-all ${statsPeriod === p ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}
                >
                  {p === 'daily' ? '일별' : p === 'weekly' ? '주별' : '월별'}
                </button>
              ))}
            </div>

            {/* 월별 선택 시 나타나는 범위 스위치 */}
            {statsPeriod === 'monthly' && (
              <div className="flex items-center justify-between bg-white px-6 py-4 rounded-[24px] border border-slate-100">
                <span className="text-xs font-black text-slate-500">데이터 조회 범위</span>
                <div className="flex space-x-2">
                  {(['1y', '2y'] as const).map(range => (
                    <button 
                      key={range}
                      onClick={() => setStatsRange(range)}
                      className={`px-4 py-2 rounded-xl text-[10px] font-black transition-all ${statsRange === range ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-50 text-slate-400'}`}
                    >
                      최근 {range === '1y' ? '1' : '2'}년
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100 overflow-hidden">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-black text-slate-800">성장 선형 그래프</h3>
                <div className="flex items-center space-x-1.5"><div className="w-2 h-2 rounded-full bg-blue-600"></div><span className="text-[10px] font-bold text-slate-400">볼륨 (kg)</span></div>
              </div>
              
              <LineChart 
                data={formattedStats} 
                selectedIndex={selectedStatIndex}
                onSelect={setSelectedStatIndex}
                isScrollable={statsPeriod === 'monthly'} // 일별/주별은 화면에 맞게, 월별은 스크롤 가능하게
              />

              {/* 상세 정보 (선택된 데이터 포인트 상세) */}
              {selectedStatDetail && (
                <div className="mt-8 p-6 bg-slate-50 rounded-[32px] border border-slate-100 animate-fadeIn">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        {statsPeriod === 'daily' ? 'Daily Report' : statsPeriod === 'weekly' ? 'Weekly Summary' : 'Monthly Accumulation'}
                      </span>
                      <h4 className="text-lg font-black text-slate-900 leading-tight">{selectedStatDetail.title}</h4>
                    </div>
                    {selectedStatDetail.hasRecord ? (
                      <div className="bg-blue-100 text-blue-600 px-3 py-1 rounded-full text-[10px] font-black">기록 있음</div>
                    ) : (
                      <div className="bg-slate-200 text-slate-500 px-3 py-1 rounded-full text-[10px] font-black">기록 없음</div>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                      <div className="text-[10px] font-black text-slate-400 uppercase mb-1">총 볼륨</div>
                      <div className="text-sm font-black text-blue-600">{selectedStatDetail.volume.toLocaleString()}kg</div>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                      <div className="text-[10px] font-black text-slate-400 uppercase mb-1">총 세트</div>
                      <div className="text-sm font-black text-slate-900">{selectedStatDetail.sets}세트</div>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                      <div className="text-[10px] font-black text-slate-400 uppercase mb-1">총 반복</div>
                      <div className="text-sm font-black text-slate-900">{selectedStatDetail.reps}회</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-8 grid grid-cols-2 gap-3 pt-6 border-t border-slate-50">
                <div>
                  <span className="text-[10px] font-black text-slate-400 uppercase">전체 최고 볼륨</span>
                  <div className="text-lg font-black text-blue-600">{Math.max(...formattedStats.map(d=>d.value)).toLocaleString()}kg</div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-black text-slate-400 uppercase">전체 평균 볼륨</span>
                  <div className="text-lg font-black text-slate-900">{(formattedStats.reduce((s,d)=>s+d.value,0)/formattedStats.length).toFixed(0).toLocaleString()}kg</div>
                </div>
              </div>
            </div>
            
            <div className="bg-slate-900 p-8 rounded-[40px] text-white flex items-center justify-between">
              <div><span className="text-[10px] font-black text-slate-400 uppercase mb-1 block">누적 총 볼륨</span><div className="text-2xl font-black">{history.reduce((s,h)=>s+h.totalVolume, 0).toLocaleString()}kg</div></div>
              <div className="text-right"><span className="text-[10px] font-black text-slate-400 uppercase mb-1 block">총 운동 횟수</span><div className="text-2xl font-black">{history.length}회</div></div>
            </div>
          </div>
        )}
      </main>

      {showManualLogModal && (
        <div className="fixed inset-0 z-[80] bg-white flex flex-col animate-fadeIn">
          <Header title="직접 기록" showBack onBack={() => setShowManualLogModal(false)} />
          <div className="flex-1 overflow-y-auto p-6 space-y-6 max-w-lg mx-auto w-full pb-40">
             <div className="space-y-4">
               {manualWorkout.exercises.map((re) => (
                 <ExerciseCard key={re.id} re={re} target="manual" onRemoveEx={() => setManualWorkout({ ...manualWorkout, exercises: manualWorkout.exercises.filter(e => e.id !== re.id) })} />
               ))}
               <div className="grid grid-cols-2 gap-3">
                 <button onClick={() => setShowExerciseSelector({ target: 'manual' })} className="py-5 bg-slate-900 text-white rounded-[24px] font-black flex items-center justify-center space-x-2"><PlusCircle size={20} /><span>종목 추가</span></button>
                 <button onClick={() => setShowRoutineSelector(true)} className="py-5 bg-blue-600 text-white rounded-[24px] font-black flex items-center justify-center space-x-2"><ClipboardList size={20} /><span>루틴 복사</span></button>
               </div>
             </div>
          </div>
          <div className="fixed bottom-0 left-0 right-0 p-6 bg-white/90 border-t z-[90]">
             <button onClick={() => {
               const totalVol = manualWorkout.exercises.reduce((s, e) => s + e.sets.reduce((ss, st) => ss + (st.weight * st.reps), 0), 0);
               setHistory([{ id: Date.now().toString(), routineName: "수동 기록", date: selectedDate, totalVolume: totalVol, duration: 45, entries: manualWorkout.exercises.map(e => ({ id: e.id, exerciseId: e.exerciseId, sets: e.sets })) }, ...history]);
               setShowManualLogModal(false);
             }} disabled={manualWorkout.exercises.length === 0} className="w-full bg-blue-600 text-white py-4.5 rounded-[24px] font-black">기록 저장</button>
          </div>
        </div>
      )}

      {editingRoutine && (
        <div className="fixed inset-0 z-[80] bg-white flex flex-col animate-fadeIn">
          <Header title="루틴 수정" showBack onBack={() => setEditingRoutine(null)} />
          <div className="flex-1 overflow-y-auto p-6 space-y-6 max-w-lg mx-auto w-full pb-32">
             <div className="bg-slate-50 p-6 rounded-[32px] border border-slate-100"><label className="text-[10px] font-black text-slate-400 uppercase mb-2 block">루틴 이름</label><input value={editingRoutine.name} onChange={e => setEditingRoutine({...editingRoutine, name: e.target.value})} className="w-full text-xl font-black bg-transparent border-none p-0 focus:ring-0" placeholder="제목"/></div>
             <div className="space-y-4">
               {editingRoutine.exercises.map((re) => (
                 <ExerciseCard key={re.id} re={re} target="routine" onRemoveEx={() => setEditingRoutine({...editingRoutine, exercises: editingRoutine.exercises.filter(e => e.id !== re.id)})} />
               ))}
               <button onClick={() => setShowExerciseSelector({ target: 'routine' })} className="w-full py-5 bg-slate-900 text-white rounded-[24px] font-black flex items-center justify-center space-x-2"><PlusCircle size={20} /><span>종목 추가</span></button>
             </div>
          </div>
          <div className="fixed bottom-0 left-0 right-0 p-6 bg-white border-t z-[90]">
             <button onClick={() => {
               const idx = routines.findIndex(r => r.id === editingRoutine.id);
               if(idx >= 0) { const n = [...routines]; n[idx] = editingRoutine; setRoutines(n); }
               else setRoutines([...routines, editingRoutine]);
               setEditingRoutine(null);
             }} className="w-full bg-blue-600 text-white py-4.5 rounded-[24px] font-black">저장</button>
          </div>
        </div>
      )}

      {showRoutineSelector && (
        <div className="fixed inset-0 z-[120] bg-slate-900/40 backdrop-blur-sm flex items-end animate-fadeIn">
          <div className="bg-white w-full rounded-t-[48px] p-8 space-y-6 max-h-[80vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center"><h3 className="text-xl font-black text-slate-900">루틴 선택</h3><button onClick={() => setShowRoutineSelector(false)} className="p-2"><X size={24}/></button></div>
            <div className="grid gap-4">
              {routines.map(r => (
                <button key={r.id} onClick={() => handleLoadRoutineToManual(r)} className="w-full flex items-center justify-between p-6 bg-slate-50 border border-slate-100 rounded-[32px] text-left"><div><div className="font-black text-slate-800 text-base">{r.name}</div><div className="text-[10px] text-slate-400 font-bold">{r.exercises.length}개의 종목</div></div><ChevronRight size={20} className="text-slate-300" /></button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showExerciseSelector && (
        <div className="fixed inset-0 z-[100] bg-white flex flex-col">
          <Header title="운동 선택" showBack onBack={() => setShowExerciseSelector(null)} />
          <div className="flex-1 overflow-y-auto p-6 space-y-6 max-w-lg mx-auto w-full">
            <div className="relative"><Search className="absolute left-4 top-4 text-slate-300" size={18} /><input type="text" placeholder="검색" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-slate-100 border-none rounded-2xl py-4 pl-12 font-bold text-sm" /></div>
            <div className="space-y-2">
              {allExercises.filter(ex => ex.name.toLowerCase().includes(searchQuery.toLowerCase())).map(ex => (
                <button key={ex.id} onClick={() => handleAddExerciseToTarget(ex.id)} className="w-full flex items-center space-x-4 p-4 bg-white border border-slate-100 rounded-2xl text-left"><div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-300 font-black text-xs">{ex.name[0]}</div><div className="flex-1"><div className="font-black text-slate-800 text-sm">{ex.name}</div><div className="text-[10px] text-slate-400 font-bold uppercase">{ex.category}</div></div><Plus size={16} className="text-blue-600" /></button>
              ))}
            </div>
          </div>
        </div>
      )}

      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
};

export default App;
