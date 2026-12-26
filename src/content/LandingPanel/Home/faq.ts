import type { FaqItem } from "@/lib/landing.types";

export const faq = {
  title: "Questions people ask",
  items: [
    { question: "Do I pay online?", answer: "No. You see the fee before you book, and you pay at the hospital on the day." },
    { question: "Can I book for my parents or children?", answer: "Yes. Add them to your account once, then choose who the visit is for each time you book." },
    { question: "What if I can’t make it?", answer: "Cancel or move your visit from your phone. Most hospitals ask for at least 4 hours’ notice, and each one shows its own limit." },
    { question: "How do I know a doctor is real?", answer: "Our team checks each doctor’s registration number and certificates. A doctor can’t take bookings until that is done." },
    { question: "What happens if my doctor takes leave?", answer: "We tell you straight away and show you new times to choose from. You don’t lose your place without knowing." },
    { question: "Can I use MediCare in an emergency?", answer: "No. If someone is in danger, call 112 or go to the nearest emergency room." },
  ] satisfies FaqItem[],
} as const;
