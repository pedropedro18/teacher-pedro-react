const NUMERO = '244923030010'; // código do país + número, só dígitos
const MENSAGEM = 'Olá! Quero saber mais sobre as aulas de inglês.';

export default function WhatsAppButton() {
  const link = `https://wa.me/${NUMERO}?text=${encodeURIComponent(MENSAGEM)}`;

  return (
    <>
      <style>{`
        .wa-btn:hover { background: #1ebe5b !important; }
        .wa-btn:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
        @media (max-width: 600px) {
          .wa-text { display: none; }
          .wa-btn { padding: 14px !important; }
        }
      `}</style>

      <a
        className="wa-btn"
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Falar no WhatsApp"
        style={{
          position: 'fixed',
          right: 16,
          bottom: 90,
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '12px 18px',
          background: '#25D366',
          color: '#fff',
          fontWeight: 700,
          fontSize: 15,
          borderRadius: 999,
          textDecoration: 'none',
          boxShadow: '0 4px 14px rgba(0,0,0,0.3)',
        }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
          <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35zM12.04 2C6.5 2 2 6.5 2 12.04c0 1.77.46 3.5 1.34 5.02L2 22l5.07-1.33a10 10 0 0 0 4.97 1.27C17.58 21.94 22 17.5 22 12.04 22 6.5 17.58 2 12.04 2z" />
        </svg>
        <span className="wa-text">WhatsApp</span>
      </a>
    </>
  );
}