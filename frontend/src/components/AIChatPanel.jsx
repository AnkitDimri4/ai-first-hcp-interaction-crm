import React, { useState } from "react";
import axios from "axios";
import { useDispatch } from "react-redux";
import { updateField } from "../redux/interactionsSlice";

const AIChatPanel = () => {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);

  const dispatch = useDispatch();

  const fieldMap = {
    hcp_name: "hcpName",
    interaction_type: "interactionType",
    date: "date",
    time: "time",
    attendees: "attendees",
    topics_discussed: "topicsDiscussed",
    materials_shared: "materialsShared",
    sentiment: "sentiment",
    follow_up_date: "followUpDate",
    key_outcomes: "keyOutcomes",
    follow_up_actions: "followUpActions",
    ai_suggested_followups: "aiSuggestedFollowups",
  };
const handleSend = async () => {
  if (!prompt.trim() || sending) return;

  const userText = prompt;
  setMessages((prev) => [...prev, { type: "user", text: userText }]);
  setSending(true);

  try {
    const backendURL = process.env.REACT_APP_BACKEND_URL;
    const res = await axios.post(`${backendURL}/agent/chat`, {
      message: userText,
    });

    const fields = res.data.fields || {};

    // The server sends a whole record or none, so its empty fields clear the previous record
    Object.keys(fieldMap).forEach((key) => {
      if (key in fields) {
        dispatch(
          updateField({
            field: fieldMap[key],
            value: fields[key],
          })
        );
      }
    });

    // Only the server knows what was saved, so show its words
    setMessages((prev) => [
      ...prev,
      {
        type: "ai",
        text: res.data.reply || "Nothing was saved.",
      },
    ]);

    setPrompt("");
  } catch (error) {
    console.error(error);
    setMessages((prev) => [
      ...prev,
      {
        type: "ai",
        text: "Error processing request. The server did not confirm that anything was saved.",
      },
    ]);
  } finally {
    setSending(false);
  }
};


  return (
    <div className="ai-chat">
      <h3>🤖 AI Assistant</h3>

      <div className="chat-window">
        {messages.map((m, i) => (
          <div key={i} className={`chat-bubble ${m.type}`}>
            {m.text}
          </div>
        ))}
      </div>

      <div className="chat-input">
        <input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe interaction or ask to edit..."
        />

        <button onClick={handleSend} disabled={sending}>
          {sending ? "Sending..." : "Send"}
        </button>
      </div>
    </div>
  );
};

export default AIChatPanel;