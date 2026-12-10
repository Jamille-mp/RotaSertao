import { Link } from 'react-router-dom';
import { useResource } from '../hooks/useOperationsApi.js';

export function PrivacyContent({ policy }) {
  return (
    <article className="space-y-3 text-sm leading-relaxed">
      <h1 className="text-2xl font-bold">Termos de uso e aviso de privacidade</h1>
      <p className="text-muted">
        Versão {policy.version} · Responsável: {policy.controller}
      </p>
      <p>
        O RotaSertão é de uso interno, com conta individual. Registre apenas operações pelas quais é
        responsável. Não compartilhe credenciais nem exporte informações sem autorização.
      </p>
      <h2 className="font-bold">Dados e acesso</h2>
      <p>
        Identificação profissional, dados do motorista e do veículo são usados no cadastro, na
        escala e na conferência documental. O sistema também registra contribuições da associação e
        eventos de auditoria. O fiscal recebe somente os dados operacionais da sua rota; informações
        cadastrais completas e financeiras ficam restritas à administração autorizada.
      </p>
      <h2 className="font-bold">Direitos e retenção</h2>
      <p>
        Você pode solicitar confirmação do tratamento, acesso e correção dos dados e exercer outros
        direitos aplicáveis. Pedidos de eliminação, oposição ou bloqueio serão avaliados pelo
        responsável, considerando as obrigações de retenção. Prestadores de infraestrutura e e-mail
        podem processar dados para manter o serviço.
      </p>
      <p>
        Canal de privacidade:{' '}
        {policy.contact ? (
          <a className="underline" href={'mailto:' + policy.contact}>
            {policy.contact}
          </a>
        ) : (
          'administração do projeto (ambiente de demonstração, sem dados reais).'
        )}{' '}
        Não envie senha ou documentos desnecessários por e-mail.
      </p>
      <p className="text-muted">
        Registrar ciência deste aviso não é consentimento geral para tratamento de dados.
      </p>
    </article>
  );
}

export function PrivacyPage() {
  const resource = useResource('/privacy');
  return (
    <main className="mx-auto max-w-3xl space-y-5 p-5 sm:p-8">
      {resource.data ? (
        <PrivacyContent policy={resource.data} />
      ) : (
        <p role={resource.error ? 'alert' : 'status'}>{resource.error || 'Carregando aviso…'}</p>
      )}
      <Link className="btn-secondary" to="/login">
        Voltar ao login
      </Link>
    </main>
  );
}
