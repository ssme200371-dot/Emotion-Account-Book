"use client";

import { createClient } from "@/utils/supabase/client";

export default function LoginPage() {
    const supabase = createClient();

    const handleLogin = async (provider: "google" | "kakao") => {
        const { error } = await supabase.auth.signInWithOAuth({
            provider,
            options: {
                redirectTo: `${window.location.origin}/auth/callback`,
            },
        });

        if (error) {
            alert("로그인 중 오류가 발생했습니다: " + error.message);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen px-6 bg-white">
            <h1 className="text-3xl font-bold mb-2">환영합니다! 👋</h1>
            <p className="text-gray-500 mb-10 text-center">
                데이터를 안전하게 보관하기 위해<br />로그인해 주세요.
            </p>

            <div className="w-full flex flex-col gap-3">
                <button
                    onClick={() => handleLogin("google")}
                    className="w-full py-4 rounded-xl border border-gray-200 flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors"
                >
                    <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="w-6 h-6" />
                    <span className="font-bold text-gray-700">Google로 계속하기</span>
                </button>

                <button
                    onClick={() => handleLogin("kakao")}
                    className="w-full py-4 rounded-xl bg-[#FEE500] flex items-center justify-center gap-2 hover:bg-[#FDD835] transition-colors"
                >
                    <img src="https://www.svgrepo.com/show/332412/kakao-talk.svg" alt="Kakao" className="w-6 h-6" />
                    <span className="font-bold text-black">카카오로 계속하기</span>
                </button>
            </div>

            <button
                onClick={() => window.history.back()}
                className="mt-8 text-gray-400 text-sm hover:text-gray-600 underline"
            >
                다음에 할게요 (둘러보기)
            </button>
        </div>
    );
}
