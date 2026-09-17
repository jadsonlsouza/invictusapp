import Link from 'next/link'

export default function Home() {
  return (
    <main className="landing">
      {/* Redirecionamento instantâneo se acessado via dispositivo móvel */}
      <script
        dangerouslySetInnerHTML={{
          __html: `if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|mobile|CriOS/i.test(navigator.userAgent) && !window.location.search.includes('landing')) { window.location.replace('/login'); }`,
        }}
      />
      <section className="landing-hero">
        <header className="landing-header">
          <img className="brand-wordmark" src="/brand/invictus-white.png" alt="Invictus Igor Menezes" />
          <Link className="landing-login" href="/login">Entrar no sistema</Link>
        </header>

        <div className="landing-intro">
          <p className="landing-eyebrow">CONSULTORIA INVICTUS</p>
          <h1>Nutrição clínica e esportiva para transformar sua rotina.</h1>
          <p className="landing-lead">Acompanhamento on-line e presencial, feito para quem quer evoluir com estratégia, consistência e uma rotina que funciona de verdade.</p>
          <div className="landing-actions">
            <a className="landing-primary" href="https://wa.me/5584996438888?text=Ol%C3%A1%2C%20quero%20saber%20mais%20sobre%20a%20Consultoria%20Invictus.">Conhecer a consultoria</a>
            <Link className="landing-secondary" href="/cadastro">Criar acesso</Link>
            <Link className="landing-text-link" href="/login">Já sou paciente</Link>
          </div>
          <ul className="landing-points" aria-label="Destaques da consultoria">
            <li>On-line e presencial</li>
            <li>Estratégia individual</li>
            <li>Sem dietas restritivas</li>
          </ul>
        </div>

        <section className="landing-about" aria-labelledby="sobre-invictus">
          <p className="landing-eyebrow">SOBRE A CONSULTORIA</p>
          <h2 id="sobre-invictus">Um plano que acompanha a sua vida.</h2>
          <p>Sou Igor Menezes, nutricionista e pós-graduando em emagrecimento e metabolismo. Meu compromisso é guiar sua evolução com uma nutrição equilibrada, realista e sustentável.</p>
        </section>

        <section className="landing-plans" aria-labelledby="planos-invictus">
          <div className="landing-section-heading">
            <p className="landing-eyebrow">FORMATOS DE ACOMPANHAMENTO</p>
            <h2 id="planos-invictus">Encontre o plano ideal para o seu momento.</h2>
          </div>
          <div className="landing-plan-grid">
            <article className="landing-plan-card">
              <span>01</span>
              <h3>Plano Essencial</h3>
              <p>Consultoria on-line para construir consistência com acompanhamento nutricional individual.</p>
            </article>
            <article className="landing-plan-card landing-plan-featured">
              <span>02</span>
              <h3>Plano Essencial + Treino</h3>
              <p>Nutrição e treino em uma estratégia integrada para direcionar sua evolução.</p>
            </article>
            <article className="landing-plan-card">
              <span>03</span>
              <h3>Plano Vital</h3>
              <p>Acompanhamento presencial com olhar próximo para saúde, performance e resultado.</p>
            </article>
          </div>
        </section>

        <footer className="landing-footer">
          <div>
            <p className="landing-eyebrow">PRONTO PARA COMEÇAR?</p>
            <h2>Sua evolução começa com o próximo passo.</h2>
          </div>
          <div className="landing-contact">
            <a href="https://instagram.com/igormenezesnutri">@igormenezesnutri</a>
            <a href="mailto:igormenezesnutri@gmail.com">igormenezesnutri@gmail.com</a>
          </div>
        </footer>
      </section>
    </main>
  )
}
