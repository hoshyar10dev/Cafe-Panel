import { useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';

// Hook سفارشی برای استفاده از AuthContext
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth باید داخل AuthProvider استفاده شود');
  }
  return context;
};

export default useAuth;