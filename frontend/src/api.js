import axios from "axios";
import { today } from "./helpers";

const SERVER = process.env.REACT_APP_BACKEND_URL;

export async function getInteractions() {
  const res = await axios.get(`${SERVER}/tools/interactions`);
  return res.data;
}

export async function sendMessage(message) {
  const res = await axios.post(`${SERVER}/agent/chat`, { message, today: today() });
  return res.data;
}

export async function saveInteraction(interaction) {
  const res = await axios.put(`${SERVER}/tools/edit-interaction`, interaction);
  return res.data;
}
