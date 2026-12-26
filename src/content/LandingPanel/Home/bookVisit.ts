import type { OrganName } from "@/lib/landing.types";

export interface SampleDoctor {
  name: string;
  degree: string;
  years: number;
  hospital: string;
  area: string;
  fee: number;
  today: readonly string[];
  tomorrow: readonly string[];
}

export interface Speciality {
  id: OrganName;
  name: string;
  doctor: string;
  doctors: readonly SampleDoctor[];
}

export const bookVisit = {
  title: "Where does it hurt?",
  text: "Pick one and try booking. These hospitals and doctors are samples, so nothing is really booked.",
  pickerLabel: "Choose a speciality",
  days: [
    { id: "today", label: "Today" },
    { id: "tomorrow", label: "Tomorrow" },
  ],
  dayLabel: "Choose a day",
  full: "No times left. Try tomorrow.",
  fee: "Fee",
  years: "years’ experience",
  ticket: {
    title: "Your visit",
    empty: "Choose a time and your visit will appear here.",
    doctor: "Doctor",
    place: "Hospital",
    time: "Time",
    pay: "Pay at the hospital",
    confirm: "Book this time",
    done: "That’s all it takes",
    doneText: "On the real site, this time would now be yours and a reminder would be set. This was only a preview.",
    again: "Try another time",
    emergency: "Chest pain or trouble breathing? Don’t book. Call 112 now.",
  },
} as const;

export const specialities: readonly Speciality[] = [
  {
    id: "heart",
    name: "Heart",
    doctor: "Heart specialist",
    doctors: [
      { name: "Dr Arjun Rao", degree: "MD, DM Cardiology", years: 14, hospital: "Banyan Court Hospital", area: "Vesu", fee: 800, today: ["4:30 pm", "5:00 pm"], tomorrow: ["10:00 am", "10:30 am", "11:30 am", "5:00 pm"] },
      { name: "Dr Meera Joshi", degree: "MD, DNB Cardiology", years: 9, hospital: "Riverside Care Hospital", area: "Adajan", fee: 650, today: ["6:15 pm"], tomorrow: ["9:15 am", "9:45 am", "12:00 pm"] },
    ],
  },
  {
    id: "lungs",
    name: "Lungs",
    doctor: "Lung specialist",
    doctors: [
      { name: "Dr Farhan Shaikh", degree: "MD Pulmonary Medicine", years: 11, hospital: "Riverside Care Hospital", area: "Adajan", fee: 600, today: ["3:30 pm", "4:00 pm", "4:30 pm"], tomorrow: ["10:15 am", "11:00 am"] },
      { name: "Dr Nisha Patel", degree: "MD, DNB Respiratory", years: 7, hospital: "Lotus Bridge Clinic", area: "Athwa", fee: 500, today: [], tomorrow: ["9:00 am", "9:30 am", "10:30 am"] },
    ],
  },
  {
    id: "eye",
    name: "Eyes",
    doctor: "Eye specialist",
    doctors: [
      { name: "Dr Kavya Desai", degree: "MS Ophthalmology", years: 12, hospital: "Lotus Bridge Clinic", area: "Athwa", fee: 450, today: ["5:30 pm"], tomorrow: ["10:00 am", "10:30 am", "11:30 am"] },
      { name: "Dr Rohan Shah", degree: "MS, FICO", years: 8, hospital: "Banyan Court Hospital", area: "Vesu", fee: 550, today: ["4:00 pm", "4:20 pm", "4:40 pm"], tomorrow: ["9:20 am", "9:40 am"] },
    ],
  },
  {
    id: "brain",
    name: "Brain and nerves",
    doctor: "Neurologist",
    doctors: [
      { name: "Dr Isha Nair", degree: "MD, DM Neurology", years: 15, hospital: "Banyan Court Hospital", area: "Vesu", fee: 900, today: [], tomorrow: ["11:00 am", "11:45 am", "4:30 pm"] },
      { name: "Dr Dev Trivedi", degree: "MD, DM Neurology", years: 10, hospital: "Riverside Care Hospital", area: "Adajan", fee: 750, today: ["5:15 pm"], tomorrow: ["10:00 am", "10:45 am"] },
    ],
  },
  {
    id: "tooth",
    name: "Teeth",
    doctor: "Dentist",
    doctors: [
      { name: "Dr Sana Mirza", degree: "BDS, MDS", years: 6, hospital: "Lotus Bridge Clinic", area: "Athwa", fee: 300, today: ["3:00 pm", "3:45 pm", "6:30 pm"], tomorrow: ["10:00 am", "12:15 pm"] },
      { name: "Dr Yash Bhatt", degree: "BDS", years: 5, hospital: "Riverside Care Hospital", area: "Adajan", fee: 250, today: ["4:15 pm"], tomorrow: ["9:30 am", "11:00 am", "1:00 pm"] },
    ],
  },
  {
    id: "knee",
    name: "Bones and joints",
    doctor: "Bone specialist",
    doctors: [
      { name: "Dr Vikram Solanki", degree: "MS Orthopaedics", years: 18, hospital: "Riverside Care Hospital", area: "Adajan", fee: 700, today: ["5:00 pm", "5:30 pm"], tomorrow: ["9:00 am", "10:00 am", "10:30 am"] },
      { name: "Dr Leena Kapadia", degree: "MS, DNB Orthopaedics", years: 9, hospital: "Banyan Court Hospital", area: "Vesu", fee: 650, today: [], tomorrow: ["11:15 am", "12:00 pm", "4:00 pm"] },
    ],
  },
];
