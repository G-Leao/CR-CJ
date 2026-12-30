import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import CardDetail from './pages/CardDetail.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Cards from './pages/Cards.jsx';
import Envios from './pages/Envios.jsx';
import Historico from './pages/Historico.jsx';
import Home from './pages/Home.jsx';
import Ocorrencias from './pages/Ocorrencias.jsx';
import Operacao from './pages/Operacao.jsx';
import Producao from './pages/Producao.jsx';
import Relatorios from './pages/Relatorios.jsx';
import Recebimentos from './pages/Recebimentos.jsx';
import Login from './pages/Login.jsx';
import Users from './pages/Users.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Home />} />
        <Route path="cartoes" element={<Cards />} />
        <Route path="cartoes/:id" element={<CardDetail />} />
        <Route path="operacao" element={<Operacao />} />
        <Route path="envios" element={<Envios />} />
        <Route path="recebimentos" element={<Recebimentos />} />
        <Route path="producao" element={<Producao />} />
        <Route path="historico" element={<Historico />} />
        <Route path="ocorrencias" element={<Ocorrencias />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="relatorios" element={<Relatorios />} />
        <Route path="usuarios" element={<ProtectedRoute adminOnly><Users /></ProtectedRoute>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
