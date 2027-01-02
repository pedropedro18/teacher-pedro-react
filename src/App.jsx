import './App.css';
import Landing from './Landing';
import { Routes, Route, Navigate } from 'react-router-dom';
import Materiais from './Materiais';
import MateriaisAdmin from './MateriaisAdmin';
import Header from './header';
import Contacto from './pages/Contacto';
import Admin from './pages/Admin';
import TesteAluno from "./TesteAluno";
import Cursos from './Cursos';
import Professor from './pages/Professor';
import Aulas from './Aulas';
import ExerciciosNiveis from './ExerciciosNiveis';
import ExerciciosTemas from './ExerciciosTemas';
import Aluno from './Aluno';
import Login from './pages/Login';
import Blog from './pages/Blog';
import BlogPost from './pages/BlogPost';
import Suporte from './pages/Contacto';
import RotaProtegida from './RotaProtegida';
import { Analytics } from "@vercel/analytics/react";
import AICenter from './AICenter.jsx';
import Desempenho from './pages/Desempenho';
import TeacherAssistant from './TeacherAssistant';
import Biblioteca from './Biblioteca.jsx';
import WhatsAppButton from './components/WhatsAppButton.jsx';
import EditorTestes from './EditorTestes';

function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/landing" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/cursos" element={<Cursos />} />
        <Route path="/aulas" element={<Aulas />} />
        <Route path="/exercicios" element={<ExerciciosNiveis />} />
        <Route path="/temas" element={<ExerciciosTemas />} />
        <Route path="/aluno" element={<Aluno />} />
        <Route path="/suporte" element={<Suporte />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:slug" element={<BlogPost />} />
        <Route path="/materiais" element={<Materiais />} />
        <Route path="/contacto" element={<Contacto />} />
        <Route path="/teste/:id" element={<TesteAluno />} />
        <Route path="/exercicios-ingles" element={<Navigate to="/exercicios" replace />} />
        <Route path="/exercicios-temas" element={<Navigate to="/temas" replace />} />
        <Route path="/ai-center" element={<RotaProtegida><AICenter /></RotaProtegida>} />
        <Route path="/desempenho" element={<Desempenho />} />
        <Route path="/biblioteca" element={<Biblioteca />} />

        <Route
          path="/professor/*"
          element={
            <RotaProtegida papeis={['professor', 'admin']}>
              <Professor />
            </RotaProtegida>
          }
        />

        <Route
          path="/materiais-admin"
          element={
            <RotaProtegida papeis={['professor', 'admin']}>
              <MateriaisAdmin />
            </RotaProtegida>
          }
        />

        <Route
          path="/teacher-assistant"
          element={
            <RotaProtegida papeis={['professor', 'admin']}>
              <TeacherAssistant />
            </RotaProtegida>
          }
        />

        <Route
          path="/admin"
          element={
            <RotaProtegida papeis={['admin']}>
              <Admin />
            </RotaProtegida>
          }
        />
<Route
  path="/editor-testes"
  element={
    <RotaProtegida papeis={['professor', 'admin']}>
      <EditorTestes token={localStorage.getItem('token')} />
    </RotaProtegida>
  }
/>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <WhatsAppButton />
      <Analytics />
    </>
  );
}

export default App;