import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { apiGet, apiPost, apiPut } from '../api/client';
import { useAuth } from '../context/AuthContext';
import SecretariaScheduleMatrix from '../components/SecretariaScheduleMatrix';
import { SECRETARIA_PORTAL_LINKS } from '../ministryNav';

export default function SecretariaPage() {
  const { token, isAuthenticated, canSecretariaPortal } = useAuth();
  const [overview, setOverview] = useState(null);
  const [cells, setCells] = useState([]);
  const [shirts, setShirts] = useState([]);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [mission, setMission] = useState({
    missionDate: '',
    theme: '',
    dressCode: '',
    leaderInfo: '',
  });
  const [savingMission, setSavingMission] = useState(false);
  const [social, setSocial] = useState({ title: '', description: '', eventDate: '' });
  const [savingSocial, setSavingSocial] = useState(false);

  const loadAll = useCallback(async () => {
    if (!token || !canSecretariaPortal) return;
    setErr('');
    try {
      const [ov, cl, sh] = await Promise.all([
        apiGet('/api/secretaria/overview', token),
        apiGet('/api/secretaria/cell-interests', token),
        apiGet('/api/secretaria/shirt-orders', token),
      ]);
      setOverview(ov);
      setCells(Array.isArray(cl) ? cl : []);
      setShirts(Array.isArray(sh) ? sh : []);
    } catch (e) {
      setErr(e.message || 'Erro ao carregar dados.');
    } finally {
      setLoading(false);
    }
  }, [token, canSecretariaPortal]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const statCards = useMemo(() => {
    if (!overview) return [];
    return [
      { label: 'Pedidos de célula (total)', value: overview.cellInterestsTotal ?? 0, hint: 'Visitantes que pediram contato' },
      { label: 'Pedidos de camiseta (total)', value: overview.shirtOrdersTotal ?? 0, hint: 'Encomendas registradas no site' },
      { label: 'Projetos de ação social', value: overview.socialProjectsTotal ?? 0, hint: 'Cadastrados na base' },
    ];
  }, [overview]);

  if (!isAuthenticated || !canSecretariaPortal) {
    return <Navigate to="/app/calendario" replace />;
  }

  const onMatrixToast = (errorText, okText) => {
    setErr(errorText || '');
    setMsg(okText || '');
  };

  const saveMission = async () => {
    setSavingMission(true);
    setMsg('');
    setErr('');
    try {
      if (!mission.missionDate || !/^\d{4}-\d{2}-\d{2}$/.test(mission.missionDate.trim())) {
        setErr('Data do culto de missões é obrigatória (AAAA-MM-DD).');
        return;
      }
      await apiPut(
        '/api/secretaria/mission-brief',
        {
          missionDate: mission.missionDate.trim(),
          theme: mission.theme,
          dressCode: mission.dressCode,
          leaderInfo: mission.leaderInfo,
        },
        token
      );
      setMsg('Informações do culto de missões guardadas. Elas aparecem na página Missões para toda a igreja.');
    } catch (e) {
      setErr(e.message || 'Falha ao guardar missões.');
    } finally {
      setSavingMission(false);
    }
  };

  const saveSocial = async () => {
    setSavingSocial(true);
    setMsg('');
    setErr('');
    try {
      if (!social.title.trim()) {
        setErr('Título do projeto social é obrigatório.');
        return;
      }
      await apiPost(
        '/api/secretaria/social-projects',
        {
          title: social.title.trim(),
          description: social.description.trim() || null,
          eventDate: social.eventDate || null,
        },
        token
      );
      setSocial({ title: '', description: '', eventDate: '' });
      setMsg('Projeto de ação social criado. Vê-lo na página Ação social (lista da API).');
      await loadAll();
    } catch (e) {
      setErr(e.message || 'Falha ao criar projeto.');
    } finally {
      setSavingSocial(false);
    }
  };

  return (
    <div className="page-paint secretaria-page-paint">
      <div className="page secretaria-page">
        <header className="secretaria-hero">
          <p className="secretaria-kicker">Organização · escalas · pedidos</p>
          <h1>Portal da secretaria</h1>
          <p className="secretaria-lead">
            Visão geral dos pedidos, grelha mensal de escalas (louvor, mídia, apoio), culto de missões e projetos sociais — mais o bloco{' '}
            <strong>Acesso às áreas da igreja</strong>, onde estão juntas as mesmas páginas que a secretaria usa no dia a
            dia (podes continuar a usá-las daqui).
          </p>
        </header>

        <section className="secretaria-section secretaria-portal-hub" aria-labelledby="sec-portal-hub">
          <h2 id="sec-portal-hub">Acesso às áreas da igreja</h2>
          <p className="secretaria-section-intro">
            Calendário, escala, ação social, células, missões e ajude-nos — tudo neste grupo para encontrares de imediato.
            Os atalhos mantêm-se aqui no topo do portal.
          </p>
          <nav className="secretaria-quick-links secretaria-quick-links--hub" aria-label="Atalhos do portal da secretaria">
            {SECRETARIA_PORTAL_LINKS.map((item) => (
              <Link key={item.to} className="secretaria-chip" to={item.to}>
                {item.label}
              </Link>
            ))}
          </nav>
        </section>

        {loading ? <p className="muted">A carregar…</p> : null}
        {err ? <div className="notice notice--err">{err}</div> : null}
        {msg ? <div className="notice notice--ok">{msg}</div> : null}

        <section className="secretaria-section" aria-labelledby="sec-overview">
          <h2 id="sec-overview">Visão geral</h2>
          <p className="secretaria-section-intro">
            Números agregados para perceberes de relance o que precisa de resposta humana. As tabelas mais abaixo mostram o
            detalhe completo.
          </p>
          <div className="secretaria-stats">
            {statCards.map((c) => (
              <div key={c.label} className="secretaria-stat-card">
                <div className="secretaria-stat-value">{c.value}</div>
                <div className="secretaria-stat-label">{c.label}</div>
                <p className="secretaria-stat-hint">{c.hint}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="secretaria-section" aria-labelledby="sec-cells">
          <h2 id="sec-cells">Pedidos de interesse em célula</h2>
          <p className="secretaria-section-intro">
            Cada linha é alguém que deixou dados na página Células. Contacta por e-mail ou telefone com empatia e registo
            simples do follow-up.
          </p>
          <div className="secretaria-table-wrap">
            <table className="secretaria-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Telefone</th>
                  <th>Mensagem</th>
                </tr>
              </thead>
              <tbody>
                {cells.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="secretaria-table-empty">
                      Sem pedidos ainda.
                    </td>
                  </tr>
                ) : (
                  cells.map((r) => (
                    <tr key={r.id}>
                      <td>{r.createdAt ? String(r.createdAt).replace('T', ' ').slice(0, 16) : '—'}</td>
                      <td>{r.nome}</td>
                      <td>
                        <a href={`mailto:${r.email}`}>{r.email}</a>
                      </td>
                      <td>{r.telefone || '—'}</td>
                      <td className="secretaria-td-msg">{r.mensagem || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="secretaria-section" aria-labelledby="sec-shirts">
          <h2 id="sec-shirts">Pedidos de camiseta / encomenda</h2>
          <p className="secretaria-section-intro">
            Pedidos feitos em <Link to="/app/ajude-nos">Ajude-nos</Link> através do formulário público. Confirma tamanhos,
            modelo (oficial ou ministério) e forma de pagamento com a pessoa.
          </p>
          <div className="secretaria-table-wrap">
            <table className="secretaria-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Telefone</th>
                  <th>Detalhe do pedido</th>
                </tr>
              </thead>
              <tbody>
                {shirts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="secretaria-table-empty">
                      Sem pedidos ainda.
                    </td>
                  </tr>
                ) : (
                  shirts.map((r) => (
                    <tr key={r.id}>
                      <td>{r.createdAt ? String(r.createdAt).replace('T', ' ').slice(0, 16) : '—'}</td>
                      <td>{r.nome}</td>
                      <td>
                        <a href={`mailto:${r.email}`}>{r.email}</a>
                      </td>
                      <td>{r.telefone || '—'}</td>
                      <td className="secretaria-td-msg">{r.details || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="secretaria-section" aria-labelledby="sec-cult">
          <h2 id="sec-cult">Escala mensal por ministério</h2>
          <p className="secretaria-section-intro">
            Três blocos (louvor e instrumentos, mídia, palavra e apoio), com datas vindas do{' '}
            <Link to="/app/calendario">calendário</Link> aprovado e opção de quartas/sexta. Cultos especiais entram pelo
            botão; ao guardar, a mesma pessoa não pode estar em duas funções no mesmo dia.
          </p>
          <SecretariaScheduleMatrix token={token} onToast={onMatrixToast} />
        </section>

        <section className="secretaria-section" aria-labelledby="sec-mission">
          <h2 id="sec-mission">Culto de missões — informações para a igreja</h2>
          <p className="secretaria-section-intro">
            Estes campos aparecem na página <Link to="/app/missoes">Missões</Link> para todos. Usa a data do culto de
            missões (ex. terceiro domingo) e preenche tema sugerido, vestimenta e quem liderará ou pregará.
          </p>
          <div className="secretaria-form-grid">
            <label className="secretaria-field">
              <span>Data do culto (AAAA-MM-DD)</span>
              <input
                type="date"
                className="secretaria-input"
                value={mission.missionDate}
                onChange={(e) => setMission((m) => ({ ...m, missionDate: e.target.value }))}
              />
            </label>
            <label className="secretaria-field secretaria-field--wide">
              <span>Tema ou foco</span>
              <input
                type="text"
                className="secretaria-input"
                value={mission.theme}
                onChange={(e) => setMission((m) => ({ ...m, theme: e.target.value }))}
                placeholder="Ex.: Igreja que envia — oferta missionária"
              />
            </label>
            <label className="secretaria-field secretaria-field--wide">
              <span>Vestimenta sugerida</span>
              <input
                type="text"
                className="secretaria-input"
                value={mission.dressCode}
                onChange={(e) => setMission((m) => ({ ...m, dressCode: e.target.value }))}
                placeholder="Ex.: Roupa confortável; ministério de louvor com camiseta dobrada"
              />
            </label>
            <label className="secretaria-field secretaria-field--wide">
              <span>Liderança / pregação</span>
              <textarea
                className="secretaria-textarea"
                rows={3}
                value={mission.leaderInfo}
                onChange={(e) => setMission((m) => ({ ...m, leaderInfo: e.target.value }))}
                placeholder="Quem conduz, homenagens especiais, testemunho de missionário, etc."
              />
            </label>
          </div>
          <div className="secretaria-actions">
            <button type="button" className="btn primary" disabled={savingMission} onClick={saveMission}>
              {savingMission ? 'A guardar…' : 'Guardar informações de missões'}
            </button>
          </div>
        </section>

        <section className="secretaria-section" aria-labelledby="sec-social">
          <h2 id="sec-social">Novo projeto de ação social</h2>
          <p className="secretaria-section-intro">
            Cria aqui um registo que alimenta a lista dinâmica da página Ação social (além do conteúdo estático de
            divulgação). Ideal para datas de campanha ou visitas agendadas.
          </p>
          <div className="secretaria-form-grid">
            <label className="secretaria-field secretaria-field--wide">
              <span>Título</span>
              <input
                type="text"
                className="secretaria-input"
                value={social.title}
                onChange={(e) => setSocial((s) => ({ ...s, title: e.target.value }))}
                placeholder="Ex.: Entrega de cobertores — junho"
              />
            </label>
            <label className="secretaria-field secretaria-field--wide">
              <span>Descrição</span>
              <textarea
                className="secretaria-textarea"
                rows={3}
                value={social.description}
                onChange={(e) => setSocial((s) => ({ ...s, description: e.target.value }))}
              />
            </label>
            <label className="secretaria-field">
              <span>Data do evento (opcional)</span>
              <input
                type="date"
                className="secretaria-input"
                value={social.eventDate}
                onChange={(e) => setSocial((s) => ({ ...s, eventDate: e.target.value }))}
              />
            </label>
          </div>
          <div className="secretaria-actions">
            <button type="button" className="btn primary" disabled={savingSocial} onClick={saveSocial}>
              {savingSocial ? 'A criar…' : 'Criar projeto'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
