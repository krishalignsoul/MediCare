import { LANDING_ROUTES } from "@/constants/routes";

export const organStage = {
  label: "What MediCare does for you",
  scenes: [
    {
      organ: "heart",
      speciality: "Heart care",
      title: "Take heart. The right doctor is close by.",
      text: "Compare hospitals near you, check who is verified, and book in a few taps.",
      cta: { label: "Find a doctor", href: LANDING_ROUTES.book },
      side: "left",
      alt: "Porcelain model of a human heart with gold arteries",
    },
    {
      organ: "lungs",
      speciality: "Lung care",
      title: "Breathe easy. We’ll tell you when it’s your turn.",
      text: "Follow your queue number from your phone, not from a crowded waiting room.",
      cta: { label: "See how a visit goes", href: LANDING_ROUTES.visit },
      side: "right",
      alt: "Porcelain model of human lungs with blue airways",
    },
    {
      organ: "eye",
      speciality: "Eye care",
      title: "See every open time before you leave home.",
      text: "A time you book is yours. Nobody else can take it.",
      cta: { label: "Look at open times", href: LANDING_ROUTES.book },
      side: "left",
      alt: "Porcelain model of a human eye with a blue and amber iris",
    },
    {
      organ: "brain",
      speciality: "Brain care",
      title: "Nothing to remember. We’ll remind you.",
      text: "Get a reminder before each visit, for you and for your family.",
      cta: { label: "Book a visit", href: LANDING_ROUTES.book },
      side: "right",
      alt: "Porcelain model of a human brain",
    },
  ],
} as const;

/** Small product previews shown beside each organ. Sample data only. */
export const stagePreviews = {
  nearby: {
    title: "Near Vesu, Surat",
    rows: [
      { name: "Banyan Court Hospital", detail: "1.2 km, open now" },
      { name: "Lotus Bridge Clinic", detail: "2.6 km, open now" },
      { name: "Riverside Care Hospital", detail: "4.1 km, opens at 4 pm" },
    ],
  },
  queue: { now: "Now with the doctor", nowNumber: 6, you: "Your number", yourNumber: 8, wait: "About 20 minutes to go" },
  times: {
    title: "Dr Kavya Desai, tomorrow",
    taken: "taken",
    slots: [
      { time: "9:00", open: false },
      { time: "9:30", open: false },
      { time: "10:00", open: true },
      { time: "10:30", open: true },
      { time: "11:00", open: false },
      { time: "11:30", open: true },
    ],
  },
  reminder: { when: "Tomorrow, 10:30 am", title: "Papa’s visit with Dr Arjun Rao", text: "Banyan Court Hospital, Vesu. Bring his old reports." },
} as const;
