"use client";

import { useEffect } from "react";

declare global {
    interface Window {
        adsbygoogle: any[];
    }
}

export default function AdBanner() {
    useEffect(() => {
        try {
            (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch (err) {
            console.error("AdSense error:", err);
        }
    }, []);

    return (
        <div className="w-full my-6 bg-gray-50 rounded-lg overflow-hidden flex justify-center items-center min-h-[100px]">
            <ins
                className="adsbygoogle"
                style={{ display: "block", width: "100%" }}
                data-ad-client="ca-pub-XXXXXXXXXXXXX" // TODO: Replace with user's Publisher ID
                data-ad-slot="1234567890" // TODO: Replace with Ad Unit ID
                data-ad-format="auto"
                data-full-width-responsive="true"
            ></ins>
        </div>
    );
}
