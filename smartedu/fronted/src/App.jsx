import './App.css'
import Admin from './Admin';



const areas = ['Inglês (A1–C2)', 'Excel', 'Programação Web']

function App() {
  if (window.location.pathname === '/admin') return <Admin />;
  return (
    <main>
      <h1>SmartEdu</h1>
      <p>Aprenda com o Teacher Pedro</p>
      {areas.map((area) => (
        <section key={area}>
          <h2>{area}</h2>
          <button type="button">Ver cursos</button>
        </section>
      ))}
    </main>
  )
}

export default App