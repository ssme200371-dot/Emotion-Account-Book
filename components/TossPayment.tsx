"use client";

import { useEffect, useRef, useState } from "react";
import { loadPaymentWidget, PaymentWidgetInstance } from "@tosspayments/payment-widget-sdk";

const clientKey = "test_ck_D5GePWvyJnrK0W0k6q8gLzN97Eoq"; // TEST KEY
const customerKey = "YbX2HuSlsC9uVJW6NMRMj"; // Random customer key for guest

export default function TossPayment({ amount, orderId, orderName }: { amount: number; orderId: string; orderName: string }) {
    const paymentWidgetRef = useRef<PaymentWidgetInstance | null>(null);
    const paymentMethodsWidgetRef = useRef<ReturnType<PaymentWidgetInstance["renderPaymentMethods"]> | null>(null);
    const [price] = useState(amount);

    useEffect(() => {
        (async () => {
            const paymentWidget = await loadPaymentWidget(clientKey, customerKey);

            const paymentMethodsWidget = paymentWidget.renderPaymentMethods(
                "#payment-widget",
                { value: price },
                { variantKey: "DEFAULT" }
            );

            paymentWidget.renderAgreement(
                "#agreement",
                { variantKey: "AGREEMENT" }
            );

            paymentWidgetRef.current = paymentWidget;
            paymentMethodsWidgetRef.current = paymentMethodsWidget;
        })();
    }, [price]);

    const handlePayment = async () => {
        const paymentWidget = paymentWidgetRef.current;
        try {
            await paymentWidget?.requestPayment({
                orderId: orderId,
                orderName: orderName,
                successUrl: window.location.origin + "/payment/success",
                failUrl: window.location.origin + "/payment/fail",
                customerEmail: "customer@example.com",
                customerName: "Anonymous",
            });
        } catch (error) {
            console.error(error);
        }
    };

    return (
        <div className="w-full bg-white p-4 rounded-xl">
            <div id="payment-widget" />
            <div id="agreement" />
            <button
                onClick={handlePayment}
                className="w-full bg-blue-600 text-white font-bold py-4 rounded-lg mt-4 text-lg hover:bg-blue-700 transition"
            >
                {amount.toLocaleString()}원 결제하기
            </button>
        </div>
    );
}
