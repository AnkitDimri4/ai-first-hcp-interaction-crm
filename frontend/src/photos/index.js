import call from "./call.webp";
import callSmall from "./call-small.webp";
import conference from "./conference.webp";
import conferenceSmall from "./conference-small.webp";
import doctor from "./doctor.webp";
import doctorSmall from "./doctor-small.webp";
import doctors from "./doctors.webp";
import doctorsSmall from "./doctors-small.webp";
import email from "./email.webp";
import emailSmall from "./email-small.webp";
import interactions from "./interactions.webp";
import interactionsSmall from "./interactions-small.webp";
import meeting from "./meeting.webp";
import meetingSmall from "./meeting-small.webp";
import report from "./report.webp";
import reportSmall from "./report-small.webp";
import today from "./today.webp";
import todaySmall from "./today-small.webp";

// Free photos from Unsplash, the README names the photographers.
// `focus` is what stays visible when a page is too flat or too narrow for the whole photo
const photos = {
  today: { large: today, small: todaySmall, focus: "80% 0%" },
  doctors: { large: doctors, small: doctorsSmall, focus: "50% 35%" },
  doctor: { large: doctor, small: doctorSmall, focus: "50% 100%" },
  interactions: { large: interactions, small: interactionsSmall, focus: "70% 25%" },
  meeting: { large: meeting, small: meetingSmall, focus: "40% 50%" },
  call: { large: call, small: callSmall, focus: "50% 55%" },
  email: { large: email, small: emailSmall, focus: "70% 70%" },
  conference: { large: conference, small: conferenceSmall, focus: "50% 60%" },
  report: { large: report, small: reportSmall, focus: "40% 35%" },
};

export default photos;

// Every type of interaction has its own photo. The assistant can also save other types, they get the meeting
export const photoFor = ({ interaction_type: type }) =>
  ["Call", "Email", "Conference"].includes(type) ? type.toLowerCase() : "meeting";
