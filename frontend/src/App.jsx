import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Route, Routes, useMatch } from "react-router";
import AssistantPanel from "./components/AssistantPanel";
import Header from "./components/Header";
import NoInteractions from "./components/NoInteractions";
import About from "./pages/About";
import Doctor from "./pages/Doctor";
import Doctors from "./pages/Doctors";
import Interactions from "./pages/Interactions";
import NotFound from "./pages/NotFound";
import Report from "./pages/Report";
import Today from "./pages/Today";
import { loadInteractions } from "./redux/interactionsSlice";

export default function App() {
  const dispatch = useDispatch();
  const isEmpty = useSelector((state) => state.interactions.items.length === 0);
  const isAssistantOpen = useSelector((state) => state.chat.isOpen);
  const needsData = !useMatch("/about");

  useEffect(() => {
    dispatch(loadInteractions());
  }, [dispatch]);

  return (
    <div className={isAssistantOpen ? "app assistant-open" : "app"}>
      <a className="skip" href="#page">
        Skip to the page
      </a>
      <Header />

      <main id="page" tabIndex={-1}>
        {isEmpty && needsData ? (
          <NoInteractions />
        ) : (
          <Routes>
            <Route path="/" element={<Today />} />
            <Route path="/doctors" element={<Doctors />} />
            <Route path="/doctors/:id" element={<Doctor />} />
            <Route path="/interactions/:id?" element={<Interactions />} />
            <Route path="/report/:date?" element={<Report />} />
            <Route path="/about" element={<About />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        )}
      </main>

      <AssistantPanel />
    </div>
  );
}
