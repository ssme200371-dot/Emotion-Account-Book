"use client";

import { useState, useEffect, useRef } from "react";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Doughnut } from "react-chartjs-2";
import Calendar from "react-calendar";
import AdBanner from "@/components/AdBanner";
import { createClient } from "@/utils/supabase/client"; // Import Supabase
import Link from "next/link"; // Import Link

ChartJS.register(ArcElement, Tooltip, Legend);

type TransactionType = "EXPENSE" | "INCOME";
type Emotion = "REWARD" | "DEPRESSION" | "STRESS" | "JOY" | "RATIONAL" | "IMPULSE" | "SOCIAL";
type IncomeSource = "SALARY" | "ALLOWANCE" | "SIDE_HUSTLE" | "OTHER" | "BONUS" | "FINANCIAL";

const EMOTIONS: { key: Emotion; label: string; color: string; emoji: string }[] = [
  { key: "REWARD", label: "🎁 보상", color: "bg-[#FFEB99]", emoji: "🎁" },
  { key: "DEPRESSION", label: "💧 우울", color: "bg-[#AECBFA]", emoji: "💧" },
  { key: "STRESS", label: "🤯 스트레스", color: "bg-[#FAD2CF]", emoji: "🤯" },
  { key: "JOY", label: "😄 즐거움", color: "bg-[#FDCFE8]", emoji: "😄" },
  { key: "RATIONAL", label: "🧠 합리적", color: "bg-[#CCFF90]", emoji: "🧠" },
  { key: "IMPULSE", label: "🔥 충동", color: "bg-[#FFABAB]", emoji: "🔥" },
  { key: "SOCIAL", label: "💕 연인", color: "bg-[#E2F0CB]", emoji: "💕" },
];

const INCOME_SOURCES: { key: IncomeSource; label: string; color: string; emoji: string }[] = [
  { key: "SALARY", label: "💵 월급", color: "bg-green-100", emoji: "💵" },
  { key: "ALLOWANCE", label: "🧧 용돈", color: "bg-orange-100", emoji: "🧧" },
  { key: "SIDE_HUSTLE", label: "📈 부수입", color: "bg-blue-100", emoji: "📈" },
  { key: "BONUS", label: "🎉 보너스", color: "bg-purple-100", emoji: "🎉" },
  { key: "FINANCIAL", label: "📉 투자", color: "bg-yellow-100", emoji: "📉" },
  { key: "OTHER", label: "💰 기타", color: "bg-gray-100", emoji: "💰" },
];

const CHART_COLORS = ["#FFEB99", "#AECBFA", "#FAD2CF", "#FDCFE8", "#CCFF90", "#FFABAB", "#E2F0CB"];

const MANTRA_MESSAGES = {
  NO_DATA: ["이번 달의 새로운 시작입니다! 📝", "첫 기록을 남겨보세요! ✨", "이번 달도 화이팅! 💪"],
  INCOME_ONLY: ["수입만 있고 지출은 없네요! 👏", "완벽한 방어력입니다! 🛡️", "통장이 살찌고 있어요! 🐷"],
  OVERSPEND: ["수입보다 지출이 많아요! 🚨 비상!", "적자가 발생했습니다! 💸 지출을 멈추세요!", "통장이 울고 있어요 😭"],
  RISK: ["위험해요! 🚧 수입의 80% 이상을 썼어요.", "이제 정말 필요한 것만 사야 해요! 🛑", "월말까지 긴축 재정 돌입!"],
  SAFE: ["아주 훌륭해요! 👏 저축왕이 될 자질이 보여요.", "여유로운 한 달이네요 ☕", "잘하고 있어요! 계속 유지하세요 ✨"],
  NORMAL: ["적절한 소비 생활 중입니다. 👌", "조금만 더 아껴볼까요? 🤏", "계획대로 잘 흘러가고 있어요 🌊"],
  EMOTION_IMPULSE: ["충동 소비가 많아요 🔥 잠시 심호흡!", "장바구니에서 24시간만 묵혀볼까요? ⏳", "지름신이 오셨나요? 🙅‍♂️"],
  EMOTION_STRESS: ["스트레스 비용 🤯 맛있는 거 먹고 풀어요!", "소비보다는 휴식이 필요할지도 몰라요 🛌", "돈 말고 나를 위해 시간을 써보세요 🌿"],
  EMOTION_DEPRESSION: ["우울할 땐 산책 어때요? 💧 기운 내요!", "햇볕 쬐고 기분 전환 해봐요 ☀️", "작은 소비로 기분이 나아진다면 OK 👌"],
  EMOTION_LOVER: ["사랑도 좋지만 통장도 챙겨야죠! 💑", "데이트 비용 점검할 시간입니다 💕", "집 데이트로 분위기 전환 어때요? 🏠"],
};

export default function Home() {
  const [tab, setTab] = useState<TransactionType>("EXPENSE");
  const [amount, setAmount] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [chartData, setChartData] = useState<any>(null);
  const [allTransactions, setAllTransactions] = useState<any[]>([]);
  const [dailyTransactions, setDailyTransactions] = useState<any[]>([]);
  const [mantra, setMantra] = useState<string>("");
  const [user, setUser] = useState<any>(null); // User state

  const fileInputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  useEffect(() => {
    // Check Auth Session
    const getUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
    };
    getUser();

    // Auth Listener
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
      }
    );

    loadData();

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [isSaved, selectedDate]);

  const loadData = () => {
    const data = JSON.parse(localStorage.getItem("transactions") || "[]");
    setAllTransactions(data);

    // Filter for Chart (All Expenses)
    const expenses = data.filter((item: any) => item.type === "EXPENSE");
    if (expenses.length > 0) {
      const counts: { [key: string]: number } = {};
      EMOTIONS.forEach(e => counts[e.key] = 0);
      expenses.forEach((item: any) => {
        if (counts[item.category] !== undefined) counts[item.category] += item.amount;
      });
      setChartData({
        labels: EMOTIONS.map(e => e.label),
        datasets: [{
          data: EMOTIONS.map(e => counts[e.key]),
          backgroundColor: CHART_COLORS,
          borderColor: "#ffffff",
          borderWidth: 2,
        }],
      });
    } else {
      setChartData(null);
    }

    // Filter for Daily List
    const todayStr = selectedDate.toDateString();
    const daily = data.filter((item: any) => new Date(item.date).toDateString() === todayStr);
    setDailyTransactions(daily);

    // Generate Mantra
    generateMantra(data, selectedDate);
  };

  const getRandomMsg = (msgs: string[]) => msgs[Math.floor(Math.random() * msgs.length)];

  const generateMantra = (data: any[], date: Date) => {
    // 1. Calculate Monthly Cumulative (1st to Current Date)
    const year = date.getFullYear();
    const month = date.getMonth();
    const startDate = new Date(year, month, 1);
    const endDate = new Date(year, month, date.getDate(), 23, 59, 59);

    const monthlyTx = data.filter((t: any) => {
      const tDate = new Date(t.date);
      return tDate >= startDate && tDate <= endDate;
    });

    const totalIncome = monthlyTx
      .filter((t: any) => t.type === "INCOME")
      .reduce((sum: number, t: any) => sum + t.amount, 0);

    const totalExpense = monthlyTx
      .filter((t: any) => t.type === "EXPENSE")
      .reduce((sum: number, t: any) => sum + t.amount, 0);

    // 2. Logic for Mantra
    let baseMessage = "";

    // If no data
    if (totalIncome === 0 && totalExpense === 0) {
      setMantra(getRandomMsg(MANTRA_MESSAGES.NO_DATA));
      return;
    }

    // Ratio Analysis
    const ratio = totalIncome > 0 ? (totalExpense / totalIncome) * 100 : 100;

    if (totalIncome === 0 && totalExpense > 0) {
      baseMessage = "수입은 0원인데 지출만 있어요! 😱";
    } else if (ratio > 100) {
      baseMessage = getRandomMsg(MANTRA_MESSAGES.OVERSPEND);
    } else if (ratio > 80) {
      baseMessage = getRandomMsg(MANTRA_MESSAGES.RISK);
    } else if (ratio < 50) {
      baseMessage = getRandomMsg(MANTRA_MESSAGES.SAFE);
    } else {
      baseMessage = getRandomMsg(MANTRA_MESSAGES.NORMAL);
    }

    // Emotion Analysis (Find Top Emotion)
    const emotionCounts: { [key: string]: number } = {};
    monthlyTx.filter((t: any) => t.type === "EXPENSE").forEach((t: any) => {
      emotionCounts[t.category] = (emotionCounts[t.category] || 0) + 1;
    });

    const topEmotion = Object.keys(emotionCounts).reduce((a, b) => emotionCounts[a] > emotionCounts[b] ? a : b, "");

    let emoMessage = "";
    if (topEmotion === "IMPULSE") emoMessage = getRandomMsg(MANTRA_MESSAGES.EMOTION_IMPULSE);
    else if (topEmotion === "STRESS") emoMessage = getRandomMsg(MANTRA_MESSAGES.EMOTION_STRESS);
    else if (topEmotion === "DEPRESSION") emoMessage = getRandomMsg(MANTRA_MESSAGES.EMOTION_DEPRESSION);
    else if (topEmotion === "SOCIAL") emoMessage = getRandomMsg(MANTRA_MESSAGES.EMOTION_LOVER);

    setMantra(emoMessage ? `${baseMessage} ${emoMessage}` : baseMessage);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    if (!amount || !selectedCategory) return alert("금액과 항목을 모두 선택해주세요.");

    const record = {
      type: tab,
      amount: Number(amount),
      category: selectedCategory,
      image: image,
      date: selectedDate.toISOString(),
    };

    const existing = JSON.parse(localStorage.getItem("transactions") || "[]");
    localStorage.setItem("transactions", JSON.stringify([...existing, record]));

    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);

    setAmount("");
    setSelectedCategory(null);
    setImage(null);
  };

  // Calendar Tile Custom Content
  const getTileContent = ({ date, view }: { date: Date; view: string }) => {
    if (view === "month") {
      const dateStr = date.toDateString();
      const transactions = allTransactions.filter((t: any) => new Date(t.date).toDateString() === dateStr);

      if (transactions.length > 0) {
        const income = transactions
          .filter((t: any) => t.type === "INCOME")
          .reduce((sum: number, t: any) => sum + t.amount, 0);

        const expense = transactions
          .filter((t: any) => t.type === "EXPENSE")
          .reduce((sum: number, t: any) => sum + t.amount, 0);

        return (
          <div className="calendar-tile-content">
            {income > 0 && <span className="calendar-daily-total calendar-income">+{income.toLocaleString()}</span>}
            {expense > 0 && <span className="calendar-daily-total calendar-expense">-{expense.toLocaleString()}</span>}
          </div>
        );
      }
    }
    return null;
  };

  const getLabel = (key: string, type: string) => {
    if (type === "EXPENSE") return EMOTIONS.find(e => e.key === key)?.label || key;
    return INCOME_SOURCES.find(s => s.key === key)?.label || key;
  };

  return (
    <div className="flex flex-col items-center w-full px-6 pt-10 pb-24">
      {/* Header with Auth */}
      <div className="w-full flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">💸 감정 비용 가계부</h1>
        {user ? (
          <button
            onClick={async () => { await supabase.auth.signOut(); setUser(null); }}
            className="text-xs text-gray-400 underline hover:text-gray-600"
          >
            로그아웃
          </button>
        ) : (
          <Link href="/login" className="bg-black text-white px-4 py-2 rounded-full text-xs font-bold shadow-md hover:bg-gray-800">
            로그인/동기화
          </Link>
        )}
      </div>

      {/* Daily Mantra Card */}
      <div className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-3xl shadow-lg p-6 mb-6 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-20 text-6xl">💬</div>
        <h3 className="text-sm font-bold opacity-80 mb-2">오늘의 소비 조언 ({selectedDate.getMonth() + 1}월 누적)</h3>
        <p className="text-lg font-bold leading-relaxed">{mantra}</p>
      </div>

      {/* Calendar Section */}
      <div className="w-full mb-6">
        <Calendar
          onChange={(val) => setSelectedDate(val as Date)}
          value={selectedDate}
          tileContent={getTileContent}
          formatDay={(locale, date) => date.getDate().toString()}
          prev2Label={null}
          next2Label={null}
        />
      </div>

      {/* selectedDate Display */}
      <h2 className="text-lg font-bold text-gray-600 mb-4">
        {selectedDate.toLocaleDateString()} {selectedDate.toDateString() === new Date().toDateString() && "(오늘)"}
      </h2>

      {/* Main Input Card */}
      <div className="w-full bg-white rounded-3xl shadow-lg p-6 mb-6 transition-all duration-300">

        {/* Tabs */}
        <div className="flex bg-gray-100 rounded-xl p-1 mb-6">
          <button
            onClick={() => { setTab("EXPENSE"); setSelectedCategory(null); }}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${tab === "EXPENSE" ? "bg-white text-black shadow-sm" : "text-gray-400"
              }`}
          >
            지출 (감정)
          </button>
          <button
            onClick={() => { setTab("INCOME"); setSelectedCategory(null); }}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${tab === "INCOME" ? "bg-white text-black shadow-sm" : "text-gray-400"
              }`}
          >
            수입 (원천)
          </button>
        </div>

        {/* Input Section */}
        <div className="w-full mb-8">
          <label className="block text-sm font-bold text-gray-500 mb-2">
            {tab === "EXPENSE" ? "지출 금액" : "입금 금액"}
          </label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            className="w-full text-4xl font-bold p-2 text-center border-b-2 border-gray-100 focus:border-gray-400 outline-none text-gray-800 placeholder-gray-200 transition-colors"
          />
        </div>

        {/* Category Grid */}
        <div className={`grid ${tab === "EXPENSE" ? "grid-cols-3" : "grid-cols-2"} gap-3 w-full mb-6`}>
          {tab === "EXPENSE"
            ? EMOTIONS.map((emo) => (
              <button
                key={emo.key}
                onClick={() => setSelectedCategory(emo.key)}
                className={`p-4 rounded-2xl text-sm font-bold transition-all duration-200 ${selectedCategory === emo.key
                  ? `${emo.color} text-gray-800 shadow-md scale-105 ring-2 ring-white`
                  : `bg-gray-50 text-gray-600 hover:bg-gray-100`
                  }`}
              >
                {emo.label}
              </button>
            ))
            : INCOME_SOURCES.map((src) => (
              <button
                key={src.key}
                onClick={() => setSelectedCategory(src.key)}
                className={`p-4 rounded-2xl text-sm font-bold transition-all duration-200 ${selectedCategory === src.key
                  ? `${src.color} text-gray-800 shadow-md scale-105 ring-2 ring-white`
                  : `bg-gray-50 text-gray-600 hover:bg-gray-100`
                  }`}
              >
                {src.label}
              </button>
            ))
          }
        </div>

        {/* Photo Upload */}
        <div className="mb-6 flex justify-center">
          <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
          <button
            onClick={() => image ? setImage(null) : fileInputRef.current?.click()}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 transition-colors"
          >
            {image ? (
              <div className="relative">
                <img src={image} alt="Preview" className="w-16 h-16 object-cover rounded-lg border border-gray-200" />
                <span className="absolute -top-2 -right-2 bg-black text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full">✕</span>
              </div>
            ) : (
              <>
                <span className="text-2xl">📸</span> 사진 추가하기
              </>
            )}
          </button>
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          className={`w-full py-4 rounded-2xl font-bold text-lg transition-all shadow-md ${isSaved ? "bg-green-500 text-white" : "bg-gray-900 text-white hover:bg-black active:scale-95"
            }`}
        >
          {isSaved ? "저장 완료! 🎉" : "기록하기"}
        </button>
      </div>

      {/* Daily History List */}
      <div className="w-full mb-6">
        <h3 className="text-md font-bold text-gray-600 mb-3 px-2">📅 {selectedDate.toLocaleDateString()} 내역</h3>
        {dailyTransactions.length === 0 ? (
          <p className="text-center text-gray-400 text-sm py-4">기록이 없습니다.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {dailyTransactions.map((tx, idx) => (
              <div key={idx} className="bg-white p-4 rounded-2xl shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">
                    {tx.type === "EXPENSE"
                      ? EMOTIONS.find(e => e.key === tx.category)?.emoji
                      : INCOME_SOURCES.find(s => s.key === tx.category)?.emoji}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-gray-800">{getLabel(tx.category, tx.type)}</p>
                    <p className="text-xs text-gray-400">{new Date(tx.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>
                <div className="text-right flex items-center gap-2">
                  <p className={`font-bold ${tx.type === "INCOME" ? "text-blue-500" : "text-red-500"}`}>
                    {tx.type === "INCOME" ? "+" : "-"}{tx.amount.toLocaleString()}
                  </p>
                  {tx.image && (
                    <button
                      onClick={() => setPreviewImage(tx.image)}
                      className="text-xs bg-gray-100 px-2 py-1 rounded-md hover:bg-gray-200"
                    >
                      📸 보기
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Statistics Section */}
      {chartData && (
        <div className="w-full bg-white rounded-3xl shadow-lg p-6 mb-6">
          <h3 className="text-lg font-bold text-gray-700 mb-4 text-center">감정별 지출 통계 (전체)</h3>
          <div className="w-48 h-48 mx-auto">
            <Doughnut data={chartData} options={{ cutout: '60%', plugins: { legend: { display: false } } }} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-gray-500">
            {EMOTIONS.map((emo, idx) => (
              <div key={idx} className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: CHART_COLORS[idx] }}></span>
                {emo.label}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ad Banner */}
      <AdBanner />

      {/* Image Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 bg-black/90 z-[70] flex items-center justify-center p-4 cursor-pointer"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-full max-h-full">
            <img src={previewImage} alt="Full Preview" className="max-w-full max-h-[90vh] rounded-lg object-contain" />
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute -top-10 right-0 text-white text-xl p-2"
            >
              ✕ 닫기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
