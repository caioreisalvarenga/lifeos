import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
import { getErrorMessage } from '../lib/utils';

export function useLoginController() {
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.token);
  const submitting = useAuthStore((s) => s.submitting);
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      if (mode === 'register') await register(name, email, password);
      else await login(email, password);
      navigate('/', { replace: true });
    } catch (e) {
      setError(getErrorMessage(e, 'Não foi possível entrar. Tente novamente.'));
    }
  }

  function switchMode() { setMode((c) => (c === 'login' ? 'register' : 'login')); setError(null); }

  return { token, submitting, mode, name, email, password, error, setName, setEmail, setPassword, handleSubmit, switchMode };
}
