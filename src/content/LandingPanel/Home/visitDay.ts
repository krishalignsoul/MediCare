export const visitDay = {
  title: "How a visit goes",
  text: "One example, from booking the night before to seeing the doctor.",
  /** sky: top and bottom colour behind each moment. dark: use white text on it. */
  moments: [
    { time: "9:10 pm", day: "The night before", title: "Book from home", text: "Pick a doctor and an open time. You can book for a parent or child too.", sky: ["#120f2b", "#4a2350"], dark: true },
    { time: "8:30 am", day: "The next morning", title: "Get a reminder", text: "It has the time, the address and what to bring.", sky: ["#f3b795", "#fbe3cf"], dark: false },
    { time: "10:18 am", day: "At the hospital", title: "Scan at reception", text: "Show your QR code. No form to fill, no name to spell out.", sky: ["#bcd3ee", "#e9f1fa"], dark: false },
    { time: "10:24 am", day: "In the waiting room", title: "Watch your number", text: "Sit, walk or get a chai. Your phone shows who is in now.", sky: ["#c5d3b4", "#ecf1e2"], dark: false },
    { time: "10:41 am", day: "Your turn", title: "See the doctor", text: "Pay at the hospital. Later, you can review the visit.", sky: ["#eec3ca", "#fbeaec"], dark: false },
  ],
  /** Words painted on the 3D phone, card and counter. */
  labels: {
    day: "Tomorrow",
    doctor: "Dr Arjun Rao",
    times: ["10:00", "10:30", "11:30", "12:00", "4:30", "5:00"],
    picked: "10:30",
    book: "Book this time",
    scan: "Scan to check in",
    number: "Now with the doctor",
  },
} as const;
