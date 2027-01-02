import { Routes, Route, Link } from "react-router-dom";
import TeacherAssistant from "../TeacherAssistant.jsx";
import Admin from "./Admin";
import Desempenho from "./Desempenho";
import EditorTestes from "../EditorTestes";

export default function Professor() {
  return (
    <>
      <Link to="/teacher-assistant">Teacher Assistant</Link>
      <Routes>
        <Route path="teacher-assistant" element={<TeacherAssistant />} />
        <Route
          path="*"
          element={
            <>
              <EditorTestes token={localStorage.getItem('token')} />
              <Admin />
              <Desempenho />
            </>
          }
        />
      </Routes>
    </>
  );
}