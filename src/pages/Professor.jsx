import { Routes, Route, Link } from "react-router-dom";
import TeacherAssistant from "../TeacherAssistant.jsx";
import Admin from "./Admin";
import Desempenho from "./Desempenho";

export default function Professor() {
  return (
    <>
      <Link to="/teacher-assistant">Teacher Assistant</Link>
      <Routes>
        <Route path="teacher-assistant" element={<TeacherAssistant />} />
        <Route path="*" element={<><Admin /><Desempenho /></>} />
      </Routes>
    </>
  );
}