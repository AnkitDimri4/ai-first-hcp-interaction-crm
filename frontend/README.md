
---

> # AI-First HCP Interaction CRM – Frontend

This repository contains the **React frontend** for the **AI-First HCP Interaction CRM**, an intelligent Customer Relationship Management system designed for **Life Sciences field representatives** to log and manage interactions with **Healthcare Professionals (HCPs)**.

Nobody fills in a form here. Users tell the **AI assistant** about a meeting, call or email in their own words, and it saves a CRM record. The pages show what is saved and what to do next.

This frontend communicates with the **FastAPI backend**, which runs the **LangGraph AI agent** responsible for extracting structured CRM data.

> This project was developed as part of the **Python Developer Internship assessment at AIVOA**.

<img alt="Four pages on a phone: Today, one doctor, one interaction and the daily call report" src="../docs/phone.webp" />

<sub>The doctors and visits in the picture are made up.</sub>

---

## Pages

| Address | Page | What it shows |
|---------|------|---------------|
| `/` | **Today** | Who to see first and why, the follow-ups of the next 7 days, and doctors without contact for 30 days |
| `/doctors` | **Doctors** | Every doctor with the last contact, the responses so far and the next follow-up. Filters show who is overdue, due soon or not seen for a long time |
| `/doctors/smith` | **One doctor** | What happened last time, the next step, and the materials the doctor already has |
| `/interactions/7` | **Interactions** | The list with search, filters and a spreadsheet to download, and one record next to it. Its follow-up can be added to a calendar |
| `/report` | **Report** | The daily call report, to copy, share or print |
| `/about` | **About** | How the assistant works, with an example. It also works while the backend sleeps |

### The Assistant

* Takes messages in natural language, typed or dictated.
* Opens the record that was saved. New values are highlighted and old ones are crossed out.
* **Undo** puts the old values back.
* Buttons such as **Log visit**, **Move date** and **Add** write the first words of the message.
* Says so when nothing was saved, and gives the text back when a request fails.

> Dictation uses the speech recognition of the browser. Chrome sends the recording to Google for this. In a browser without speech recognition the button is hidden.

---

## Tech Stack

Frontend technologies used:

* **React 18**
* **Redux Toolkit** (state management)
* **React Redux**
* **React Router** (pages and addresses)
* **Axios** (API communication)
* **CSS** for styling, with the font **Figtree**

Testing utilities included:

* Jest
* React Testing Library
* Jest DOM

---

## Frontend Architecture

Main project structure:

```
frontend/
├── package.json
├── public/                       # page frame, icons, preview picture, robots.txt, sitemap.xml
└── src/
    ├── index.js                  # starts the app
    ├── App.jsx                   # header, page and assistant
    ├── App.css                   # colours, text sizes, buttons and cards for every page
    ├── api.js                    # all requests to the backend
    ├── helpers.js                # dates, follow-ups, who to see first, the report
    ├── useDictation.js           # speech to text
    ├── usePageHead.js            # title and description of every page
    ├── pages/                    # one file per page
    ├── components/               # AssistantPanel, InteractionList, InteractionRecord, …
    ├── photos/
    ├── redux/
    │   ├── store.js
    │   ├── interactionsSlice.js  # the saved interactions, the last change, Undo
    │   └── chatSlice.js          # the chat with the assistant
    ├── App.test.js               # what a user does and sees
    ├── helpers.test.js           # the rules for dates, follow-ups, the report and the spreadsheet
    └── usePageHead.test.js       # index.html, sitemap.xml and usePageHead.js say the same
```

---

## Backend Communication

The frontend communicates with the backend AI agent using **Axios**.

Example request flow:

1. User enters a message in the **assistant**.

Example prompt:

> I met Dr Smith today at 3 PM to discuss Product X efficiency. I shared brochures and the response was positive. We will follow up on 25 March.

2. Frontend sends the message to the backend:

```
POST /agent/chat
```

3. Backend AI agent:

* Extracts structured fields
* Saves interaction to database
* Returns the saved record and a message that says what was saved

4. Frontend loads all records again and opens the one that was just saved:

```
GET /tools/interactions
```

The page shows what is in the database, and not what the message says. So a record that was not saved can never look like a saved one.

5. **Undo** sends the old values back:

```
PUT /tools/edit-interaction
```

---

## Search Engines and Link Previews

`/` and `/about` are for search engines. Each has its own title and description, and both are in `public/sitemap.xml`. All other pages show visits, so they ask search engines not to list them (`noindex`).

* `src/usePageHead.js` sets the title, description and canonical address of every page.
* `public/index.html` has the words and the picture that LinkedIn or WhatsApp show when somebody shares the link, and the same facts as structured data ([schema.org](https://schema.org/WebApplication)).
* For another web address, replace `ai-first-hcp-interaction-crm.vercel.app` in `src/usePageHead.js` and in `index.html`, `robots.txt` and `sitemap.xml` in `public/`.

---

## Design Rules

* One font, **Figtree**. Its files are part of the project, so nothing is loaded from another server.
* Text is 14 px or larger (12 px only in the menu of a phone), with a contrast of at least 4.5 to 1.
* Yellow belongs to the assistant: its button, and every value that it wrote.
* On touch screens, buttons are at least 44 px high, so they are easy to press with a finger.
* Every page has one main heading, and a link that lets keyboard users skip the menu.

---

## Setup

### 1 Install Dependencies

Navigate to the frontend folder:

```
cd frontend
```

Install packages:

```
npm install
```

---

### 2 Environment Variables

Create `frontend/.env` (not committed) with the address of the backend:

```env
REACT_APP_BACKEND_URL=http://localhost:8000
```

---

### 3 Backend Requirement

The frontend requires the backend API to be running.

Start backend:

```
uvicorn app.main:app --reload
```

---

### 4 Run the Development Server

```
npm start
```

Application runs at:

```
http://localhost:3000
```

---

### 5 Run the Tests

```
npm test
```

---

## Photos

All photos are free to use under the [Unsplash License](https://unsplash.com/license). They were cropped, and their colours slightly changed. In the photo for calls, the name on the coat is covered.

| Page | Photographer |
|------|--------------|
| [Today](https://unsplash.com/photos/MJmsLpeHPfg) | [Vitaly Gariev](https://unsplash.com/@silverkblack) |
| [Doctors](https://unsplash.com/photos/AB0r9z7eRYg) | [Vitaly Gariev](https://unsplash.com/@silverkblack) |
| [One doctor](https://unsplash.com/photos/xDNwySMfR5I) | [Vitaly Gariev](https://unsplash.com/@silverkblack) |
| [Interactions](https://unsplash.com/photos/2kopEHjST-g) | [Vitaly Gariev](https://unsplash.com/@silverkblack) |
| [Meeting](https://unsplash.com/photos/J5UTvRgse7Q) | [Nappy](https://unsplash.com/@nappystudio) |
| [Call](https://unsplash.com/photos/L8tWZT4CcVQ) | [National Cancer Institute](https://unsplash.com/@nci) |
| [Email](https://unsplash.com/photos/FQQoUPVb_1c) | [Vitaly Gariev](https://unsplash.com/@silverkblack) |
| [Conference](https://unsplash.com/photos/1-aA2Fadydc) | [Quilia](https://unsplash.com/@heyquilia) |
| [Report](https://unsplash.com/photos/8WYkI3cEZm8) | [Vitaly Gariev](https://unsplash.com/@silverkblack) |

---

## Author

**Ankit Dimri**  
Full-Stack & AI Developer  
📍 Dehradun, India  

[![GitHub](https://img.shields.io/badge/GitHub-AnkitDimri4-black?logo=github)](https://github.com/AnkitDimri4)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Ankit%20Dimri-blue?logo=linkedin)](https://linkedin.com/in/ankit-dimri-a6ab98263)
[![LeetCode](https://img.shields.io/badge/LeetCode-Profile-orange?logo=leetcode)](https://leetcode.com/u/user4612MW/)

### Technologies Used in This Project

![React](https://img.shields.io/badge/Library-React-blue?logo=react)
![Redux](https://img.shields.io/badge/State-Redux_Toolkit-purple?logo=redux)
![React Redux](https://img.shields.io/badge/State_Management-React_Redux-purple)
![React Router](https://img.shields.io/badge/Routing-React_Router-red?logo=reactrouter)
![Axios](https://img.shields.io/badge/API-Axios-green)
![CSS](https://img.shields.io/badge/Style-CSS-blue?logo=css3)
![Status](https://img.shields.io/badge/Project-Active-brightgreen)

---

### Project Info

- **Project:** AI-First HCP Interaction CRM – Frontend  
- **Purpose:** Python Developer Internship Assessment  
- **Organization:** AIVOA  
- **Year:** 2026

---

<div align="center">
Built with ❤️ by <b>Ankit Dimri</b>
</div>

---
