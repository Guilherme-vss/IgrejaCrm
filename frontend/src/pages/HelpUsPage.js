import React, { useEffect, useMemo, useState } from 'react';

import { apiGet, apiPost } from '../api/client';

import { CHURCH_NAME } from '../config';



function qrUrlForPix(pixKey) {

  if (!pixKey || !String(pixKey).trim()) return null;

  const enc = encodeURIComponent(String(pixKey).trim());

  return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${enc}`;

}



function digitsOnly(s) {

  return String(s || '').replace(/\D/g, '');

}



function waHref(phoneDigits, message) {

  const d = digitsOnly(phoneDigits);

  if (!d) return null;

  const q = message ? `?text=${encodeURIComponent(message)}` : '';

  return `https://wa.me/${d}${q}`;

}



function formatBRL(value) {

  const n = Number(value);

  if (!Number.isFinite(n)) return '—';

  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n);

}



export default function HelpUsPage() {

  const [cfg, setCfg] = useState(null);

  const [err, setErr] = useState('');

  const [faqOpen, setFaqOpen] = useState(false);

  const [shirtForm, setShirtForm] = useState({ nome: '', email: '', telefone: '', details: '' });

  const [shirtMsg, setShirtMsg] = useState('');

  const [shirtErr, setShirtErr] = useState('');

  const [shirtSaving, setShirtSaving] = useState(false);



  useEffect(() => {

    let cancelled = false;

    (async () => {

      try {

        const data = await apiGet('/api/church/help-config');

        if (!cancelled) setCfg(data);

      } catch (e) {

        if (!cancelled) setErr(e.message || 'Não foi possível carregar as informações.');

      }

    })();

    return () => {

      cancelled = true;

    };

  }, []);



  const pixKey = cfg?.pixKey || '';

  const qrSrc = cfg?.pixQrImageUrl || qrUrlForPix(pixKey);

  const shirtEmail = cfg?.shirtOrderEmail || 'secretaria@igreja.com';

  const bazarEmail = cfg?.bazarInfoEmail || shirtEmail;

  const bazarWa = cfg?.bazarWhatsapp || '';

  const shirtWa = cfg?.shirtSalesWhatsapp || '';

  const shirtPaymentNote =

    cfg?.shirtPaymentNote ||

    'Na secretaria aceitamos Pix, cartão e dinheiro para camisas oficiais e de ministério.';



  const mailCompra = `mailto:${shirtEmail}?subject=${encodeURIComponent('Compra de camisa oficial')}&body=${encodeURIComponent(

    `Olá,\n\nGostaria de comprar camisa(s) oficial(is) da ${CHURCH_NAME}.\n\nQuantidade:\nTamanhos (P/M/G/GG):\nForma de pagamento:\n\nObrigado(a),\n`

  )}`;



  const mailEncomenda = `mailto:${shirtEmail}?subject=${encodeURIComponent('Encomenda de camisas — turma / ministério')}&body=${encodeURIComponent(

    `Olá,\n\nSomos o ministério de: \nGostaríamos de encomendar camisas com modelo anual.\n\nQuantidades por tamanho:\nPrazo desejado:\n\nObrigado(a),\n`

  )}`;



  const mailBazar = `mailto:${bazarEmail}?subject=${encodeURIComponent('Bazar de roupas — doação ou compra')}&body=${encodeURIComponent(

    `Olá,\n\nTenho interesse no bazar (doação de peças ou compra).\n\nMensagem:\n\nObrigado(a),\n`

  )}`;



  const bazaarItems = Array.isArray(cfg?.bazaarClothing) ? cfg.bazaarClothing : [];

  const churchShirts = Array.isArray(cfg?.churchShirts) ? cfg.churchShirts : [];



  const officialShirts = useMemo(

    () => churchShirts.filter((s) => String(s.category).toUpperCase() === 'OFFICIAL'),

    [churchShirts]

  );

  const ministryShirts = useMemo(

    () => churchShirts.filter((s) => String(s.category).toUpperCase() === 'MINISTRY'),

    [churchShirts]

  );



  const bazarWaGeneral = waHref(

    bazarWa,

    `Olá! Vim pela página da ${CHURCH_NAME} e gostaria de falar sobre o bazar de roupas.`

  );



  const shirtInterestHref = (item) => {

    const price = formatBRL(item.price);

    const stock =

      item.orderOnly || Number(item.stockQuantity) <= 0

        ? 'A peça está sem estoque — quero encomendar.'

        : `Há interesse na compra (estoque informado no site: ${item.stockQuantity}).`;

    return waHref(

      shirtWa,

      `Olá! Vim pela página da ${CHURCH_NAME}.\n\nCamisa: ${item.name}\nPreço de referência: ${price}\n${stock}\nForma de pagamento: Pix, cartão ou dinheiro na secretaria.\n\nObrigado(a)!`

    );

  };



  const bazarItemWa = (item) => {
    const preco = formatBRL(Number.isFinite(Number(item.price)) ? item.price : 5);
    return waHref(
      bazarWa,
      `Olá! Tenho interesse na peça do bazar: "${item.title}" — ${preco}${item.sizeLabel ? ` (tamanho/medida: ${item.sizeLabel})` : ''}. Sou da ${CHURCH_NAME}.`
    );
  };



  const faqList = Array.isArray(cfg?.faq) ? cfg.faq : [];

  const channels = Array.isArray(cfg?.fundraisingChannels) ? cfg.fundraisingChannels : [];

  async function submitShirtOrder(e) {
    e.preventDefault();
    setShirtErr('');
    setShirtMsg('');
    if (!shirtForm.nome.trim() || !shirtForm.email.trim()) {
      setShirtErr('Nome e e-mail são obrigatórios.');
      return;
    }
    setShirtSaving(true);
    try {
      await apiPost(
        '/api/public/shirt-order',
        {
          nome: shirtForm.nome.trim(),
          email: shirtForm.email.trim(),
          telefone: shirtForm.telefone.trim() || null,
          details: shirtForm.details.trim() || null,
        },
        null
      );
      setShirtMsg('Pedido registado. A secretaria vai contactar-te sobre tamanhos, modelo e pagamento.');
      setShirtForm({ nome: '', email: '', telefone: '', details: '' });
    } catch (ex) {
      setShirtErr(ex.message || 'Não foi possível enviar.');
    } finally {
      setShirtSaving(false);
    }
  }



  function renderShirtCard(item) {

    const href = shirtInterestHref(item);

    const orderOnly = Boolean(item.orderOnly) || Number(item.stockQuantity) <= 0;

    return (

      <article key={item.id} className="help-us-product-card">

        {item.photoUrl ? (

          <div className="help-us-product-photo">

            <img src={item.photoUrl} alt="" loading="lazy" />

          </div>

        ) : (

          <div className="help-us-product-photo help-us-product-photo--placeholder" aria-hidden />

        )}

        <div className="help-us-product-body">

          <h3>{item.name}</h3>

          {item.ministryName && <p className="help-us-product-meta">Ministério: {item.ministryName}</p>}

          {item.description && <p className="help-us-product-desc">{item.description}</p>}

          <p className="help-us-product-price">{formatBRL(item.price)}</p>

          <p className={`help-us-stock-badge ${orderOnly ? 'help-us-stock-badge--order' : ''}`}>

            {orderOnly ? 'Apenas encomenda (fale na secretaria)' : `Em estoque: ${item.stockQuantity}`}

          </p>

          {href ? (

            <a className="btn primary help-us-wa-btn" href={href} target="_blank" rel="noopener noreferrer">

              WhatsApp — camisas

            </a>

          ) : (

            <a className="btn outline" href={mailCompra}>

              E-mail — camisas

            </a>

          )}

        </div>

      </article>

    );

  }



  return (

    <div className="page help-us-page">

      <header className="help-us-hero">

        <p className="help-us-kicker">Generosidade</p>

        <h1>Ajude-nos</h1>

        <p className="help-us-lead">

          Sua contribuição sustenta cultos, ação social e manutenção do templo. Abaixo estão o Pix, um versículo que nos

          inspira, o bazar de roupas, camisas oficiais e de ministério, e outras formas de apoiar além do dízimo e da

          oferta no culto.

        </p>

      </header>



      {err && <p className="notice form-error">{err}</p>}

      <section className="help-shirt-order-card" aria-labelledby="shirt-order-title">
        <h2 id="shirt-order-title">Encomenda de camiseta (registo para a secretaria)</h2>
        <p className="muted" style={{ marginTop: 0, marginBottom: '0.85rem', fontSize: '0.92rem' }}>
          Descreve modelo (oficial ou de ministério), tamanhos e quantidades. A secretaria vê o pedido no portal e
          responde por e-mail ou WhatsApp.
        </p>
        {shirtErr ? <p className="notice form-error">{shirtErr}</p> : null}
        {shirtMsg ? <p className="notice notice--ok">{shirtMsg}</p> : null}
        <form onSubmit={submitShirtOrder}>
          <div className="help-shirt-order-grid">
            <label>
              Nome
              <input
                value={shirtForm.nome}
                onChange={(e) => setShirtForm((f) => ({ ...f, nome: e.target.value }))}
                autoComplete="name"
                required
              />
            </label>
            <label>
              E-mail
              <input
                type="email"
                value={shirtForm.email}
                onChange={(e) => setShirtForm((f) => ({ ...f, email: e.target.value }))}
                autoComplete="email"
                required
              />
            </label>
            <label>
              Telefone / WhatsApp
              <input
                value={shirtForm.telefone}
                onChange={(e) => setShirtForm((f) => ({ ...f, telefone: e.target.value }))}
                autoComplete="tel"
              />
            </label>
            <label style={{ gridColumn: '1 / -1' }}>
              Detalhe do pedido (tamanhos, modelo, quantidade)
              <textarea
                rows={4}
                value={shirtForm.details}
                onChange={(e) => setShirtForm((f) => ({ ...f, details: e.target.value }))}
                placeholder="Ex.: 2x camisa oficial GG — encomenda; ou camisa do ministério de louvor M e G…"
              />
            </label>
          </div>
          <button type="submit" className="btn primary" style={{ marginTop: '0.75rem' }} disabled={shirtSaving}>
            {shirtSaving ? 'A enviar…' : 'Enviar pedido'}
          </button>
        </form>
      </section>

      <section className="card help-us-pix-section" aria-labelledby="help-pix-title">

        <h2 id="help-pix-title">Pix da igreja</h2>

        {pixKey ? (

          <>

            <p className="help-us-pix-key">

              Chave: <strong>{pixKey}</strong>

            </p>

            {qrSrc && (

              <div className="help-us-qr-wrap">

                <img src={qrSrc} alt="QR Code para copiar e colar Pix" className="help-us-qr" width={220} height={220} />

              </div>

            )}

          </>

        ) : (

          <p className="muted">A chave Pix ainda não foi configurada no servidor (entre em contato com a secretaria).</p>

        )}

        <blockquote className="help-us-verse">

          <p>&ldquo;{cfg?.verseText || 'Cada um contribua segundo propôs no coração…'}&rdquo;</p>

          <footer>— {cfg?.verseReference || '2 Coríntios 9:7'}</footer>

        </blockquote>

      </section>



      <section className="card help-us-bazaar" aria-labelledby="help-bazaar-title">

        <h2 id="help-bazaar-title">Bazar de roupas</h2>

        <p className="help-us-section-lead">
          Peças doadas pela igreja e pela comunidade. <strong>Cada peça do bazar custa R$ 5,00.</strong> As imagens
          mostram os modelos em exposição. Para combinar retirada e forma de pagamento, fale com a equipe do bazar pelo
          WhatsApp.
        </p>

        <div className="help-us-bazaar-actions">

          {bazarWaGeneral ? (

            <a className="btn primary" href={bazarWaGeneral} target="_blank" rel="noopener noreferrer">

              WhatsApp — bazar

            </a>

          ) : null}

          <a className="btn outline" href={mailBazar}>

            E-mail — bazar

          </a>

        </div>

        {bazaarItems.length === 0 ? (

          <p className="muted">Nenhuma peça cadastrada no momento. Volte em breve ou use o contato acima.</p>

        ) : (

          <ul className="help-us-product-grid">

            {bazaarItems.map((item) => {

              const href = bazarItemWa(item);

              return (

                <li key={item.id} className="help-us-product-card help-us-product-card--bazaar">

                  {item.photoUrl ? (

                    <div className="help-us-product-photo">

                      <img src={item.photoUrl} alt="" loading="lazy" />

                    </div>

                  ) : (

                    <div className="help-us-product-photo help-us-product-photo--placeholder" aria-hidden />

                  )}

                  <div className="help-us-product-body">

                    <h3>{item.title}</h3>

                    {item.sizeLabel && (

                      <p className="help-us-product-meta">

                        Tamanho / medida: <strong>{item.sizeLabel}</strong>

                      </p>

                    )}

                    {item.conditionNote && <p className="help-us-product-desc">{item.conditionNote}</p>}

                    {item.description && <p className="help-us-product-desc">{item.description}</p>}

                    <p className="help-us-product-price">
                      {formatBRL(Number.isFinite(Number(item.price)) ? item.price : 5)}
                    </p>

                    {href ? (

                      <a className="btn primary help-us-wa-btn" href={href} target="_blank" rel="noopener noreferrer">

                        Tenho interesse (WhatsApp)

                      </a>

                    ) : (

                      <a className="btn outline" href={mailBazar}>

                        Falar sobre esta peça

                      </a>

                    )}

                  </div>

                </li>

              );

            })}

          </ul>

        )}

      </section>



      <section className="card help-us-shirts" aria-labelledby="help-shirts-title">

        <h2 id="help-shirts-title">Camisas da igreja e de ministérios</h2>

        <p className="help-us-payment-banner">{shirtPaymentNote}</p>

        <p className="help-us-section-lead muted">

          Quando o estoque de um modelo zerar, a opção passa a ser somente encomenda (não se aplica ao bazar).

        </p>



        <h3 className="help-us-subheading">Camisas oficiais</h3>

        {officialShirts.length === 0 ? (

          <p className="muted">Nenhuma camisa oficial listada no momento.</p>

        ) : (

          <div className="help-us-product-grid help-us-product-grid--row">{officialShirts.map(renderShirtCard)}</div>

        )}



        <h3 className="help-us-subheading">Camisas de ministérios</h3>

        {ministryShirts.length === 0 ? (

          <p className="muted">Nenhuma camisa de ministério listada no momento.</p>

        ) : (

          <div className="help-us-product-grid help-us-product-grid--row">{ministryShirts.map(renderShirtCard)}</div>

        )}



        <div className="help-us-actions help-us-actions--tight">

          <a className="btn outline" href={mailCompra}>

            E-mail — compra

          </a>

          <a className="btn outline" href={mailEncomenda}>

            E-mail — encomenda em grupo

          </a>

        </div>

      </section>



      <section className="card help-us-channels" aria-labelledby="help-channels-title">

        <h2 id="help-channels-title">Como arrecadamos além de dízimo e oferta</h2>

        <ul className="help-us-channel-list">

          {channels.map((ch, i) => (

            <li key={i} className="help-us-channel-item">

              <h3>{ch.titulo}</h3>

              <p>{ch.descricao}</p>

            </li>

          ))}

        </ul>

        <div className="help-us-actions">

          <a className="btn primary" href={mailBazar}>

            Falar sobre o bazar

          </a>

          <a className="btn outline" href={mailCompra}>

            Comprar camisa

          </a>

          <a className="btn outline" href={mailEncomenda}>

            Encomendar camisas

          </a>

        </div>

      </section>



      <section className="card help-us-faq">

        <button type="button" className="btn primary help-us-faq-toggle" onClick={() => setFaqOpen((o) => !o)}>

          {faqOpen ? 'Fechar dúvidas frequentes' : 'Dúvidas frequentes'}

        </button>

        {faqOpen && (

          <ul className="help-us-faq-list">

            {faqList.map((item, idx) => (

              <li key={idx}>

                <h3>{item.pergunta}</h3>

                <p>{item.resposta}</p>

              </li>

            ))}

          </ul>

        )}

      </section>

    </div>

  );

}

