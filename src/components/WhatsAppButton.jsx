const NUMERO = '244923030010';
const MENSAGEM = 'Olá! Quero saber mais sobre as aulas de inglês.';

export default function WhatsAppButton() {
  const link = `https://wa.me/${NUMERO}?text=${encodeURIComponent(MENSAGEM)}`;

  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar no WhatsApp"
      style={{
        position: 'fixed',
        left: 16,
        bottom: 16,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '12px 16px',
        background: '#25D366',
        color: '#fff',
        fontWeight: 700,
        fontSize: 15,
        borderRadius: 999,
        textDecoration: 'none',
        boxShadow: '0 4px 14px rgba(0,0,0,0.3)',
      }}
    >
      <span style={{ fontSize: 20 }}>💬</span>
      WhatsApp
    </a>
  );
}