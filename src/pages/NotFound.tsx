import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <article>
      <h1>Página não encontrada</h1>
      <p className="lede">O endereço não corresponde a nenhuma seção do Atlas.</p>
      <p><Link to="/">Ir para a visão geral</Link> ou use a busca no topo para encontrar um município ou indicador.</p>
    </article>
  );
}
