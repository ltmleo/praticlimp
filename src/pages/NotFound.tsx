import Brand from '../components/Brand';
import Icon from '../components/Icon';
import { company } from '../data/company';
import { basePath, contact } from '../utils/site';

// Servida pelo GitHub Pages como 404.html em qualquer endereço inexistente.
// Sem Header: os links do menu são âncoras da página inicial.
export default function NotFound() {
 return (
  <main className="container legal not-found">
   <Brand />
   <p className="eyebrow"><span className="small-rule"/> PÁGINA NÃO ENCONTRADA</p>
   <h1>Este endereço <span>não existe mais.</span></h1>
   <p>O site da Pratic Limp foi renovado e alguns endereços antigos deixaram de existir. As informações sobre a terceirização de limpeza estão na página inicial.</p>
   <div className="hero-actions">
    <a className="button button-blue" href={basePath}>Ir para a página inicial <span><Icon name="arrow" size={20}/></span></a>
    <a className="hero-secondary" href={contact}>Conversar pelo WhatsApp <Icon name="chat" size={17}/></a>
   </div>
   <p>Se preferir, ligue para <a href={company.phoneHref}>{company.phone}</a>.</p>
  </main>
 );
}
