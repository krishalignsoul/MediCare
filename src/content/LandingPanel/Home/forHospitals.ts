export const forHospitals = {
  title: "Run a hospital? Give your front desk a calmer morning.",
  text: "Reception, doctors and managers work from one list, and each person sees only what their job needs.",
  points: [
    { title: "No double bookings", text: "A doctor’s time can be booked once, even if they work at two hospitals." },
    { title: "Walk-ins fit in", text: "Reception adds a walk-in to the same list as online visits." },
    { title: "Leave without chaos", text: "When a doctor is away, affected patients are asked to pick a new time." },
  ],
  joinTitle: "How to join",
  join: ["Send your registration details and licence.", "Our team checks them and replies with a decision.", "Add your doctors and hours, then open for bookings."],
  desk: {
    title: "Banyan Court Hospital",
    text: "Front desk, sample day",
    columns: { number: "No.", patient: "Patient", doctor: "Doctor", time: "Time", status: "Status" },
    rows: [
      { number: "5", patient: "Harsh P.", doctor: "Dr Rao", time: "10:00", status: "Done" },
      { number: "6", patient: "Jaya M.", doctor: "Dr Rao", time: "10:15", status: "With doctor" },
      { number: "7", patient: "Imran K.", doctor: "Dr Rao", time: "10:30", status: "Waiting" },
      { number: "8", patient: "Pia S.", doctor: "Dr Rao", time: "10:45", status: "Waiting" },
      { number: "–", patient: "Neel D.", doctor: "Dr Shah", time: "11:00", status: "Not here yet" },
    ],
  },
} as const;
